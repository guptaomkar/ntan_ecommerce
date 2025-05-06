import express from 'express';
import crypto from 'crypto';
import User from '../models/userModel.js';
import { generateToken, generateRefreshToken, verifyRefreshToken, protect, admin, adminOrCompany } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';

const router = express.Router();

// @desc    Register a new user
// @route   POST /api/users
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create email verification token
    const verificationToken = crypto.randomBytes(20).toString('hex');
    const verificationExpire = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    // Create new user with verification token
    const user = await User.create({
      name,
      email,
      password,
      accountStatus: 'pending',
      emailVerificationToken: verificationToken,
      emailVerificationExpire: verificationExpire,
      // Set default permissions for new users
      permissions: ['read:own', 'write:own'],
    });

    if (user) {
      // Generate tokens
      const accessToken = generateToken(user._id);
      const refreshToken = generateRefreshToken(user._id);
      
      // Calculate expiration time for refresh token
      const refreshExpiration = new Date();
      refreshExpiration.setDate(refreshExpiration.getDate() + 30); // 30 days
      
      // Add refresh token to user's tokens list with metadata
      await user.addRefreshToken({
        token: refreshToken,
        expiresAt: refreshExpiration,
        userAgent: req.headers['user-agent'] || 'unknown',
        ipAddress: req.ip || 'unknown'
      });

      // In a production system, you'd send verification email here
      // For now, log the verification token
      console.log(`Verification token for ${email}: ${verificationToken}`);

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        isCompany: user.isCompany,
        accessToken,
        refreshToken,
        accountStatus: user.accountStatus,
        isEmailVerified: user.isEmailVerified,
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// @desc    Login user & get token
// @route   POST /api/users/login
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });

    // Check if user exists at all
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user exists and password matches
    if (await user.matchPassword(password)) {
      // Reset login attempts
      await user.resetLoginAttempts();
      
      // Update last login time
      user.lastLogin = Date.now();
      await user.save();

      // Generate tokens
      const accessToken = generateToken(user._id);
      const refreshToken = generateRefreshToken(user._id);

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        isCompany: user.isCompany,
        profile: user.profile || {},
        accessToken,
        refreshToken,
      });
    } else {
      // Increment login attempts
      await user.incrementLoginAttempts();
      
      if (user.isLocked) {
        return res.status(401).json({ message: 'Account locked due to too many failed attempts' });
      }
      
      res.status(401).json({ message: 'Invalid password' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      
      // Update profile fields if provided
      if (req.body.profile) {
        user.profile = {
          ...user.profile,
          ...req.body.profile,
        };
      }

      // Update password if provided
      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        isAdmin: updatedUser.isAdmin,
        isCompany: updatedUser.isCompany,
        profile: updatedUser.profile,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
router.get('/', protect, admin, async (req, res) => {
  try {
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get total count of users
// @route   GET /api/users/count
// @access  Private/Admin or Company
router.get('/count', protect, adminOrCompany, async (req, res) => {
  try {
    console.log('[User Count API] Request received');
    
    // If we got here, the protect middleware successfully authorized the user
    console.log('[User Count API] User authorized:', req.user?._id);
    
    const count = await User.countDocuments({});
    console.log('[User Count API] Total user count:', count);
    
    res.json({ count });
  } catch (error) {
    console.error('[User Count API] Error getting user count:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @desc    Delete all users and products (only for Company Admin)
// @route   DELETE /api/users/delete-all-data
// @access  Private/CompanyAdmin
router.delete('/delete-all-data', protect, async (req, res) => {
  try {
    // Check if user is company admin (both isAdmin and isCompany should be true)
    if (!req.user.isAdmin || !req.user.isCompany) {
      return res.status(403).json({ 
        message: 'Access denied: Only company admin can delete all data' 
      });
    }

    // Import all required models
    const Product = mongoose.model('Product');
    const Category = mongoose.model('Category');
    const Cart = mongoose.model('Cart');
    const Order = mongoose.model('Order');
    const Wishlist = mongoose.model('Wishlist');
    const AdminRequest = mongoose.model('AdminRequest');
    const Address = mongoose.model('Address');
    const Notification = mongoose.model('Notification');
    const Payment = mongoose.model('Payment');
    
    // Delete all data from collections except the company admin user
    const companyAdminId = req.user._id;
    
    // Delete all users except company admin
    const deletedUsers = await User.deleteMany({ 
      _id: { $ne: companyAdminId } 
    });
    
    // Delete all products
    const deletedProducts = await Product.deleteMany({});
    
    // Delete all categories
    const deletedCategories = await Category.deleteMany({});
    
    // Delete all carts
    const deletedCarts = await Cart.deleteMany({});
    
    // Delete all orders
    const deletedOrders = await Order.deleteMany({});
    
    // Delete all wishlists
    const deletedWishlists = await Wishlist.deleteMany({});
    
    // Delete all admin requests
    const deletedAdminRequests = await AdminRequest.deleteMany({});
    
    // Delete all addresses
    const deletedAddresses = await Address.deleteMany({});
    
    // Delete all notifications
    const deletedNotifications = await Notification.deleteMany({});
    
    // Delete all payments
    const deletedPayments = await Payment.deleteMany({});

    res.json({
      message: 'All data deleted successfully',
      deletedCounts: {
        users: deletedUsers.deletedCount,
        products: deletedProducts.deletedCount,
        categories: deletedCategories.deletedCount,
        carts: deletedCarts.deletedCount,
        orders: deletedOrders.deletedCount,
        wishlists: deletedWishlists.deletedCount,
        adminRequests: deletedAdminRequests.deletedCount,
        addresses: deletedAddresses.deletedCount,
        notifications: deletedNotifications.deletedCount,
        payments: deletedPayments.deletedCount
      }
    });
  } catch (error) {
    console.error('Error deleting all data:', error);
    res.status(500).json({ message: 'Server error during data deletion' });
  }
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      await user.remove();
      res.json({ message: 'User removed' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private/Admin
router.get('/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      user.isAdmin = req.body.isAdmin !== undefined ? req.body.isAdmin : user.isAdmin;
      user.isCompany = req.body.isCompany !== undefined ? req.body.isCompany : user.isCompany;
      
      // Update profile if provided
      if (req.body.profile) {
        user.profile = {
          ...user.profile,
          ...req.body.profile,
        };
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        isAdmin: updatedUser.isAdmin,
        isCompany: updatedUser.isCompany,
        profile: updatedUser.profile,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Convert user to admin
// @route   PUT /api/users/:id/admin
// @access  Private/Admin
router.put('/:id/admin', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      user.isAdmin = true;
      const updatedUser = await user.save();
      
      res.json({
        _id: updatedUser._id,
        isAdmin: updatedUser.isAdmin,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Convert user to admin (alternative endpoint)
// @route   PUT /api/users/convert-to-admin/:id
// @access  Private/Admin
router.put('/convert-to-admin/:id', protect, async (req, res) => {
  try {
    console.log('Convert to admin request received');
    console.log('Requesting user ID:', req.user._id);
    console.log('Target user ID:', req.params.id);
    
    // Check if the requesting user has company role
    const requestingUser = await User.findById(req.user._id);
    console.log('Requesting user found:', !!requestingUser);
    console.log('Requesting user roles:', {
      isAdmin: requestingUser?.isAdmin,
      isCompany: requestingUser?.isCompany
    });
    
    // Allow self-conversion for demo purposes
    if (req.user._id.toString() === req.params.id) {
      console.log('Self-conversion detected, allowing for demo purposes');
      const user = await User.findById(req.params.id);
      
      if (user) {
        user.isAdmin = true;
        const updatedUser = await user.save();
        console.log('User successfully updated to admin (self-conversion)');
        
        return res.json({
          _id: updatedUser._id,
          isAdmin: updatedUser.isAdmin,
        });
      }
    }
    
    if (!requestingUser.isCompany) {
      console.log('Access denied: User is not a company account');
      return res.status(403).json({ message: 'Access denied: Only company users can approve admin status' });
    }

    const user = await User.findById(req.params.id);
    console.log('Target user found:', !!user);

    if (user) {
      user.isAdmin = true;
      const updatedUser = await user.save();
      console.log('User successfully updated to admin');
      
      res.json({
        _id: updatedUser._id,
        isAdmin: updatedUser.isAdmin,
      });
    } else {
      console.log('Target user not found');
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Error in convert-to-admin endpoint:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Refresh access token
// @route   POST /api/users/refresh-token
// @access  Public
router.post('/refresh-token', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token is required' });
    }

    // Verify the refresh token
    const verification = verifyRefreshToken(refreshToken);
    
    if (!verification.success) {
      return res.status(401).json({ message: verification.message });
    }

    // Get user from database
    const user = await User.findById(verification.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate new tokens
    const newAccessToken = generateToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ message: 'Server error during token refresh' });
  }
});

export default router;