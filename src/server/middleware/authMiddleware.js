import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

// Middleware to protect routes
export const protect = async (req, res, next) => {
  try {
    let token;
    
    // Check if token exists in the Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      // Get token from header (format: "Bearer TOKEN")
      token = req.headers.authorization.split(' ')[1];
      
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
      
      // Find user by id from decoded token (exclude password)
      req.user = await User.findById(decoded.id).select('-password');
      
      if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }
      
      next();
    } else {
      res.status(401).json({ message: 'Not authorized, no token' });
    }
  } catch (error) {
    console.error(error);
    res.status(401).json({ message: 'Not authorized, invalid token' });
  }
};

// Middleware to check if user is admin
export const admin = (req, res, next) => {
  if (req.user && req.user.isAdmin) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as an admin' });
  }
};

// Middleware to check if user is a company
export const company = (req, res, next) => {
  if (req.user && req.user.isCompany) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a company' });
  }
};

// Middleware to verify admin or company role
export const adminOrCompany = (req, res, next) => {
  if (req.user && (req.user.isAdmin || req.user.isCompany)) {
    next();
  } else {
    res.status(401).json({ message: 'Not authorized as admin or company' });
  }
};

// Generate JWT token
export const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_jwt_secret', {
    expiresIn: '30d',
  });
};