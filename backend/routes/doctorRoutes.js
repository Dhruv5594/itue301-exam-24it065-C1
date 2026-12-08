const express = require('express');
const Doctor = require('../models/Doctor');
const cache = require('../utils/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors
router.get('/', async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedDoctors.length,
        data: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ createdAt: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors, 60);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors,
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/v1/doctors/:id
router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body.isAvailable === 'boolean') {
      updates.isAvailable = req.body.isAvailable;
    }
    if (req.body.consultationFee !== undefined) {
      updates.consultationFee = req.body.consultationFee;
    }
    if (req.body.name !== undefined) {
      updates.name = req.body.name;
    }
    if (req.body.specialization !== undefined) {
      updates.specialization = req.body.specialization;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid update fields provided.',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor availability updated successfully.',
      data: doctor,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
