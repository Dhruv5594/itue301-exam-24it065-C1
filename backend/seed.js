require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Amit Shah',
    specialization: 'Cardiologist',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Neha Patel',
    specialization: 'Dermatologist',
    consultationFee: 700,
    isAvailable: true,
  },
  {
    name: 'Dr. Rahul Mehta',
    specialization: 'General Physician',
    consultationFee: 300,
    isAvailable: false,
  },
];

const seed = async () => {
  try {
    await connectDB();

    for (const docData of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: docData.name, specialization: docData.specialization },
        { $set: docData },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log('Seeded 3 doctors successfully.');

    const doctorPassword = await bcrypt.hash('Doctor@123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        $set: {
          name: 'Dr. Amit Shah',
          email: 'doctor@medislot.com',
          password: doctorPassword,
          phone: '9876543210',
          role: 'doctor',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const patientPassword = await bcrypt.hash('Patient@123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        $set: {
          name: 'Dhruv Patel',
          email: 'patient@medislot.com',
          password: patientPassword,
          phone: '9876501234',
          role: 'patient',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('Seeded demo doctor (doctor@medislot.com) and patient (patient@medislot.com).');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seed();
