const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const store = {
  enabled: false,
  users: [],
  doctors: [],
  appointments: [],
};

const initMemoryStore = async () => {
  const [doctorHash, patientHash] = await Promise.all([
    bcrypt.hash('Doctor@123', 10),
    bcrypt.hash('Patient@123', 10),
  ]);

  const now = new Date().toISOString();

  store.users = [
    {
      _id: '675000000000000000000001',
      name: 'Dr. Amit Shah',
      email: 'doctor@medislot.com',
      password: doctorHash,
      phone: '9876543210',
      role: 'doctor',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: '675000000000000000000002',
      name: 'Dhruv Patel',
      email: 'patient@medislot.com',
      password: patientHash,
      phone: '9876501234',
      role: 'patient',
      createdAt: now,
      updatedAt: now,
    },
  ];

  store.doctors = [
    {
      _id: '675000000000000000000101',
      name: 'Dr. Amit Shah',
      specialization: 'Cardiologist',
      consultationFee: 500,
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: '675000000000000000000102',
      name: 'Dr. Neha Patel',
      specialization: 'Dermatologist',
      consultationFee: 700,
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: '675000000000000000000103',
      name: 'Dr. Rahul Mehta',
      specialization: 'General Physician',
      consultationFee: 300,
      isAvailable: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  store.appointments = [];
  store.enabled = true;
};

const newObjectId = () => new mongoose.Types.ObjectId().toString();

module.exports = { store, initMemoryStore, newObjectId };
