const express = require('express');
const { createAdmin, login, register } = require('../controllers/authController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/admin', authGuard, authorize('admin'), createAdmin);

module.exports = router;
