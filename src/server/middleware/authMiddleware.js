import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

// Simple in-memory cache for authenticated users - in production use Redis/Memcached
const userCache = {
  users: new Map(),
  maxCacheAge: 5 * 60 * 1000, // 5 minutes
  
  getUser: function(userId) {
    const cachedData = this.users.get(userId);
    if (cachedData && (Date.now() - cachedData.timestamp) < this.maxCacheAge) {
      return cachedData.user;
    }
    return null;
  },
  
  setUser: function(userId, user) {
    this.users.set(userId, {
      user,
      timestamp: Date.now()
    });
  },
  
  invalidateUser: function(userId) {
    this.users.delete(userId);
  }
};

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
      
      try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
        
        // Check for token expiration
        if (decoded.exp && Date.now() >= decoded.exp * 1000) {
          return res.status(401).json({ message: 'Token expired, please login again' });
        }
        
        // Check cache first for performance
        const cachedUser = userCache.getUser(decoded.id);
        if (cachedUser) {
          req.user = cachedUser;
          return next();
        }
        
        // Find user by id from decoded token (exclude password)
        const user = await User.findById(decoded.id).select('-password');
        
        if (!user) {
          return res.status(401).json({ message: 'Not authorized, user not found' });
        }
        
        // Store in cache for future requests
        userCache.setUser(decoded.id, user);
        
        // Add user to request object
        req.user = user;
        
        next();
      } catch (err) {
        console.error('Token verification error:', err.message);
        
        if (err.name === 'JsonWebTokenError') {
          return res.status(401).json({ message: 'Invalid token format or signature' });
        } else if (err.name === 'TokenExpiredError') {
          return res.status(401).json({ message: 'Token expired, please login again' });
        } else {
          return res.status(401).json({ message: 'Token validation failed' });
        }
      }
    } else {
      res.status(401).json({ message: 'Not authorized, no token' });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ message: 'Server authentication error' });
  }
};

// Middleware to check if user is admin
export const admin = (req, res, next) => {
  // Allow both true company owners (isAdmin=true AND isCompany=true)
  // as well as approved admins (isCompany=true)
  if (req.user && (req.user.isAdmin || req.user.isCompany)) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as an admin' });
  }
};

// Middleware to check if user is a company
export const company = (req, res, next) => {
  // Only company owners have isAdmin=true AND isCompany=true
  if (req.user && req.user.isAdmin && req.user.isCompany) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a company owner' });
  }
};

// Middleware to verify admin or company role
export const adminOrCompany = (req, res, next) => {
  // Allow both admin users (isCompany=true) and company owners (isAdmin=true AND isCompany=true)
  if (req.user && req.user.isCompany) {
    next();
  } else {
    res.status(401).json({ message: 'Not authorized as admin or company' });
  }
};

// Generate JWT access token
export const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_jwt_secret', {
    expiresIn: process.env.JWT_EXPIRE || '1d', // Default 1 day, configurable via env var
  });
};

// Generate refresh token with longer expiration
export const generateRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.REFRESH_TOKEN_SECRET || 'your_refresh_token_secret', {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRE || '30d', // Default 30 days, configurable via env var
  });
};

// Verify refresh token and generate new access token
export const verifyRefreshToken = (refreshToken) => {
  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET || 'your_refresh_token_secret');
    return {
      userId: decoded.id,
      success: true
    };
  } catch (error) {
    return {
      success: false,
      message: 'Invalid refresh token'
    };
  }
};

// Clean the user cache periodically to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [userId, data] of userCache.users.entries()) {
    if (now - data.timestamp > userCache.maxCacheAge) {
      userCache.users.delete(userId);
    }
  }
}, 60000); // Clean up every minute