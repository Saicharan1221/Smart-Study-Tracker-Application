const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

async function authMiddleware(req, res, next) {
  const authorizationHeader = req.headers.authorization;
  const [scheme, token] = authorizationHeader?.split(' ') || [];

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      success: false,
      message: 'A valid Bearer token is required.',
    });
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }

  if (!payload || typeof payload !== 'object' || !payload.id) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }

  try {
    const student = await Student.findById(payload.id);

    if (!student) {
      return res.status(401).json({
        success: false,
        message: 'Student account no longer exists.',
      });
    }

    req.student = student;
    return next();
  } catch (error) {
    console.error('Authentication lookup failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to authenticate student.',
    });
  }
}

module.exports = authMiddleware;
