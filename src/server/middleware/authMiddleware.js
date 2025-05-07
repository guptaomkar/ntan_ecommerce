import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

// Hardcoded company owner constants - should match frontend
const COMPANY_OWNER_EMAIL = process.env.COMPANY_OWNER_EMAIL || 'owner@company.com';
const COMPANY_OWNER_ID = '6819b523a96748fb8ef71200'; // Updated to match the real MongoDB ID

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

// Create a hardcoded company owner object for special access
const createCompanyOwnerUser = () => {
  return {
    _id: COMPANY_OWNER_ID,
    name: 'Company Owner',
    email: COMPANY_OWNER_EMAIL,
    isAdmin: true,
    isCompany: true
  };
};

// Check if a token is a company owner token
const isCompanyOwnerToken = (token) => {
  try {
    // Decode the token without verification
    const decoded = jwt.decode(token);
    
    // Check if this is a company owner token
    return decoded && decoded.id === COMPANY_OWNER_ID;
  } catch (err) {
    return false;
  }
}

// Middleware to protect routes
export const protect = async (req, res, next) => {
  try {
    // Check for company owner special header first
    if (req.headers['x-company-owner'] === 'true') {
      console.log('Detected company owner request - bypassing normal authentication');
      
      // Create a hardcoded company owner user
      req.user = createCompanyOwnerUser();
      return next();
    }
    
    let token;
    
    // Check if token exists in the Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
      
      if (!token) {
        console.log('No token found in Authorization header');
        return res.status(401).json({ message: 'Not authorized, token missing' });
      }
      
      // Check if this is a company owner token before regular verification
      if (isCompanyOwnerToken(token)) {
        console.log('Detected company owner token - bypassing standard verification');
        req.user = createCompanyOwnerUser();
        return next();
      }
      
      try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
        
        // Check for user in cache first
        let user = userCache.getUser(decoded.id);
        
        if (!user) {
          // If not in cache, get from database
          user = await User.findById(decoded.id).select('-password');
          
          if (!user) {
            console.log(`User not found for ID: ${decoded.id}`);
            return res.status(401).json({ 
              message: 'User not found or deleted',
              code: 'USER_NOT_FOUND',
              requireLogout: true
            });
          }
          
          // Add to cache
          userCache.setUser(decoded.id, user);
        }
        
        req.user = user;
        next();
      } catch (error) {
        console.error('JWT verification error:', error.message);
        return res.status(401).json({ 
          message: 'Not authorized, token invalid',
          requireLogout: true
        });
      }
    } else {
      console.log('No Authorization header found');
      return res.status(401).json({ message: 'Not authorized, no token' });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ message: 'Server error in authentication' });
  }
};

// Middleware to check if user is admin
export const admin = (req, res, next) => {
  // Check if user exists
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  
  console.log(`Admin middleware check: user=${req.user._id}, isAdmin=${req.user.isAdmin}, isCompany=${req.user.isCompany}`);
  
  // Both types of admin users have access: 
  // 1. Regular admin/seller (isAdmin=false, isCompany=true)
  // 2. Company owner (isAdmin=true, isCompany=true)
  if (req.user.isAdmin || req.user.isCompany) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as an admin' });
  }
};

// Middleware to check if user is a company
export const company = (req, res, next) => {
  // Check for hardcoded company owner first
  if (req.user && req.user._id === COMPANY_OWNER_ID) {
    return next();
  }
  
  // Only company owners have isAdmin=true AND isCompany=true
  if (req.user && req.user.isAdmin && req.user.isCompany) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a company owner' });
  }
};

// Middleware to verify admin or company role
export const adminOrCompany = (req, res, next) => {
  // Check for hardcoded company owner first
  if (req.user && req.user._id === COMPANY_OWNER_ID) {
    return next();
  }
  
  // Allow both admin users (isCompany=true) and company owners (isAdmin=true AND isCompany=true)
  if (req.user && req.user.isCompany) {
    next();
  } else {
    res.status(401).json({ message: 'Not authorized as admin or company' });
  }
};

// Middleware to check if user is a company owner (has BOTH isAdmin=true AND isCompany=true)
export const companyOwner = (req, res, next) => {
  // Check if user exists
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  
  console.log(`Company owner check: user=${req.user._id}, isAdmin=${req.user.isAdmin}, isCompany=${req.user.isCompany}`);
  
  // Only company owners have both flags set to true
  if (req.user.isAdmin && req.user.isCompany) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a company owner' });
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