const jwt = require('jsonwebtoken');
const { dbGet } = require('../models/database');

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-me';

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    {
      email: user.email,
      role: user.role,
      fullName: user.full_name
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

// Verify JWT token middleware
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Fetch fresh user data
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [decoded.email]);
    
    if (!user) {
      return res.status(403).json({ error: 'User not found' });
    }

    req.user = {
      email: user.email,
      role: user.role,
      fullName: user.full_name
    };
    
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

// Role-based authorization middleware
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

module.exports = {
  generateToken,
  authenticateToken,
  requireRole
};
