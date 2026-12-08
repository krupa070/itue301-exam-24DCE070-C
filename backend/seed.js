const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
    email: 'ananya@medislot.com',
    phone: '9876543210',
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
    email: 'vikram@medislot.com',
    phone: '9876543211',
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Pediatrics',
    consultationFee: 500,
    isAvailable: false,
    email: 'priya@medislot.com',
    phone: '9876543212',
  },
  {
    name: 'Dr. Rajesh Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 1000,
    isAvailable: true,
    email: 'rajesh@medislot.com',
    phone: '9876543213',
  },
];

async function seed() {
  try {
    await connectDB();
    const hashedDoctorPassword = await bcrypt.hash('Doctor@123', 10);

    let firstDoctorId = null;

    for (const docData of SEED_DOCTORS) {
      let doctorDoc = await Doctor.findOne({ name: docData.name });
      if (!doctorDoc) {
        doctorDoc = await Doctor.create({
          name: docData.name,
          specialization: docData.specialization,
          consultationFee: docData.consultationFee,
          isAvailable: docData.isAvailable,
        });
        console.log(`Seeded doctor: ${docData.name}`);
      } else {
        console.log(`Doctor already exists, skipping: ${docData.name}`);
      }

      if (!firstDoctorId) {
        firstDoctorId = doctorDoc._id;
      }

      const existingDocUser = await User.findOne({ email: docData.email });
      if (!existingDocUser) {
        await User.create({
          name: docData.name,
          email: docData.email,
          password: hashedDoctorPassword,
          phone: docData.phone,
          role: 'doctor',
          doctorId: doctorDoc._id,
        });
        console.log(`Seeded doctor login: ${docData.email} (password: Doctor@123)`);
      } else if (!existingDocUser.doctorId) {
        existingDocUser.doctorId = doctorDoc._id;
        await existingDocUser.save();
        console.log(`Linked doctor login ${docData.email} to ${docData.name}`);
      }
    }

    // Keep legacy doctor@medislot.com linked to Dr. Ananya Sharma
    const legacyDoctorEmail = 'doctor@medislot.com';
    const existingLegacyDoctor = await User.findOne({ email: legacyDoctorEmail });
    if (!existingLegacyDoctor) {
      await User.create({
        name: 'Dr. Ananya Sharma',
        email: legacyDoctorEmail,
        password: hashedDoctorPassword,
        phone: '9876543210',
        role: 'doctor',
        doctorId: firstDoctorId,
      });
      console.log(`Seeded doctor user account: ${legacyDoctorEmail} (password: Doctor@123)`);
    } else if (!existingLegacyDoctor.doctorId && firstDoctorId) {
      existingLegacyDoctor.doctorId = firstDoctorId;
      await existingLegacyDoctor.save();
      console.log(`Linked ${legacyDoctorEmail} to Dr. Ananya Sharma`);
    }

    // Seed Admin account
    const adminEmail = 'admin@medislot.com';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedAdminPassword = await bcrypt.hash('Admin@123', 10);
      await User.create({
        name: 'Clinic Admin',
        email: adminEmail,
        password: hashedAdminPassword,
        phone: '9999999999',
        role: 'admin',
      });
      console.log(`Seeded admin account: ${adminEmail} (password: Admin@123)`);
    } else {
      console.log(`Admin user already exists, skipping: ${adminEmail}`);
    }

    console.log('Database seeding completed.');
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
