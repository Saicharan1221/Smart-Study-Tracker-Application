const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

async function signup(req, res) {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== 'string' ||
      name.trim() === '' ||
      typeof email !== 'string' ||
      email.trim() === '' ||
      typeof password !== 'string' ||
      password.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingStudent = await Student.findOne({ email: normalizedEmail });

    if (existingStudent) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const student = await Student.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: 'Student account created successfully.',
      student: {
        name: student.name,
        email: student.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    console.error('Student signup failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to create student account.',
    });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      email.trim() === '' ||
      typeof password !== 'string' ||
      password.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const student = await Student.findOne({ email: normalizedEmail });

    if (!student || !(await bcrypt.compare(password, student.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = jwt.sign({ id: student._id }, process.env.JWT_SECRET);

    return res.status(200).json({
      success: true,
      token,
      student: {
        name: student.name,
        email: student.email,
      },
    });
  } catch (error) {
    console.error('Student login failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to log in.',
    });
  }
}

function getMe(req, res) {
  return res.status(200).json({
    success: true,
    student: {
      name: req.student.name,
      email: req.student.email,
    },
  });
}

module.exports = { signup, login, getMe };
