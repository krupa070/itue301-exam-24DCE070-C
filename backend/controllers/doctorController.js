const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const cache = require('../config/cache');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DOCTORS_CACHE_KEY = 'doctors:all';
const DOCTORS_CACHE_TTL = 60;

async function getDoctors(req, res, next) {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors, DOCTORS_CACHE_TTL);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleDoctorAvailability(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor ID.',
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

async function createDoctor(req, res, next) {
  let createdDoctor = null;
  try {
    const { name, specialization, consultationFee, email, password, phone } = req.body;

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters long.',
      });
    }

    createdDoctor = await Doctor.create({
      name,
      specialization,
      consultationFee: Number(consultationFee),
      isAvailable: true,
    });

    const hashedPassword = await bcrypt.hash(password, 10);
    const doctorUser = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: 'doctor',
      doctorId: createdDoctor._id,
    });

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      doctor: createdDoctor,
      user: {
        _id: doctorUser._id,
        name: doctorUser.name,
        email: doctorUser.email,
        phone: doctorUser.phone,
        role: doctorUser.role,
        doctorId: doctorUser.doctorId,
      },
    });
  } catch (err) {
    if (createdDoctor) {
      await Doctor.findByIdAndDelete(createdDoctor._id).catch(() => {});
    }
    return next(err);
  }
}

module.exports = {
  getDoctors,
  createDoctor,
  toggleDoctorAvailability,
};
