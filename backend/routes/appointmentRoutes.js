const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const { store, newObjectId } = require('../utils/memoryStore');

const router = express.Router();

const ALLOWED_TRANSITIONS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const findAppointmentByIdOrNo = (idOrNo) => {
  if (mongoose.Types.ObjectId.isValid(idOrNo)) {
    return Appointment.findById(idOrNo);
  }
  return Appointment.findOne({ appointmentNo: idOrNo });
};

const populateMemoryAppointment = (appt) => {
  const doc = store.doctors.find((d) => d._id === appt.doctorId);
  const patient = store.users.find((u) => u._id === appt.patientId);
  return {
    ...appt,
    doctorId: doc ? { _id: doc._id, name: doc.name, specialization: doc.specialization } : null,
    patientId: patient
      ? { _id: patient._id, name: patient.name, email: patient.email, phone: patient.phone }
      : appt.patientId,
  };
};

// POST /api/v1/appointments
router.post('/', authGuard, validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    const doctor = store.enabled
      ? store.doctors.find((d) => d._id === doctorId)
      : await Doctor.findById(doctorId);

    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable for booking.',
      });
    }

    const utcMidnightDate = new Date(`${date}T00:00:00.000Z`);

    const existingSlot = store.enabled
      ? store.appointments.find(
          (a) =>
            a.doctorId === doctorId &&
            a.date === date &&
            a.timeSlot === timeSlot &&
            a.status !== 'cancelled'
        )
      : await Appointment.findOne({
          doctorId,
          date: utcMidnightDate,
          timeSlot,
          status: { $ne: 'cancelled' },
        });

    if (existingSlot) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    // Fee is strictly calculated on backend; client-supplied fee is ignored
    const calculatedFee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const randomDigits = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `MS${Date.now()}${randomDigits}`;

    let responseData;
    if (store.enabled) {
      const now = new Date().toISOString();
      const appt = {
        _id: newObjectId(),
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date,
        timeSlot,
        visitType,
        fee: calculatedFee,
        status: 'booked',
        createdAt: now,
        updatedAt: now,
      };
      store.appointments.push(appt);
      responseData = populateMemoryAppointment(appt);
    } else {
      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId,
        date: utcMidnightDate,
        timeSlot,
        visitType,
        fee: calculatedFee,
        status: 'booked',
      });
      await appointment.populate('doctorId', 'name specialization');
      responseData = appointment;
    }

    appointmentEvents.emit('appointment-booked', {
      appointmentNo,
      doctorName: doctor.name,
      date,
      timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      data: responseData,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/appointments/my
router.get('/my', authGuard, async (req, res, next) => {
  try {
    const appointments = store.enabled
      ? store.appointments
          .filter((a) => a.patientId === req.user.id)
          .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)))
          .map(populateMemoryAppointment)
      : await Appointment.find({ patientId: req.user.id })
          .sort({ date: -1, createdAt: -1 })
          .populate('doctorId', 'name specialization')
          .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/appointments (for DoctorPanel)
router.get('/', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const appointments = store.enabled
      ? [...store.appointments]
          .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)))
          .map(populateMemoryAppointment)
      : await Appointment.find()
          .sort({ date: -1, createdAt: -1 })
          .populate('doctorId', 'name specialization')
          .populate('patientId', 'name email phone')
          .lean();

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    if (store.enabled) {
      const idx = store.appointments.findIndex(
        (a) => a._id === req.params.id || a.appointmentNo === req.params.id
      );
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Appointment not found.' });
      }
      const appointment = store.appointments[idx];
      if (appointment.patientId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only cancel your own appointments.',
        });
      }
      if (appointment.status !== 'booked') {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel an appointment with status '${appointment.status}'. Only booked appointments can be cancelled.`,
        });
      }
      appointment.status = 'cancelled';
      appointment.updatedAt = new Date().toISOString();
      return res.status(200).json({
        success: true,
        message: 'Appointment cancelled successfully.',
        data: populateMemoryAppointment(appointment),
      });
    }

    const appointment = await findAppointmentByIdOrNo(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'. Only booked appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/appointments/:id/status
router.patch('/:id/status', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    if (store.enabled) {
      const idx = store.appointments.findIndex(
        (a) => a._id === req.params.id || a.appointmentNo === req.params.id
      );
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Appointment not found.' });
      }
      const appointment = store.appointments[idx];
      const expectedNext = ALLOWED_TRANSITIONS[appointment.status];
      if (!expectedNext || expectedNext !== status) {
        return res.status(400).json({
          success: false,
          message: expectedNext
            ? `Invalid status progression from '${appointment.status}' to '${status}'. Next valid status is '${expectedNext}'.`
            : `Appointment with status '${appointment.status}' cannot be transitioned further.`,
        });
      }
      appointment.status = status;
      appointment.updatedAt = new Date().toISOString();
      return res.status(200).json({
        success: true,
        message: `Appointment status updated to '${status}'.`,
        data: populateMemoryAppointment(appointment),
      });
    }

    const appointment = await findAppointmentByIdOrNo(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNext = ALLOWED_TRANSITIONS[appointment.status];
    if (!expectedNext || expectedNext !== status) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status progression from '${appointment.status}' to '${status}'. Next valid status is '${expectedNext}'.`
          : `Appointment with status '${appointment.status}' cannot be transitioned further.`,
      });
    }

    appointment.status = status;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${status}'.`,
      data: appointment,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
