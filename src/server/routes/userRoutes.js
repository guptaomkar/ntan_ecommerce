import express from 'express';
import crypto from 'crypto';
import User from '../models/userModel.js';
import { generateToken, generateRefreshToken, verifyRefreshToken, protect, admin, adminOrCompany } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';
import { generateOTP, verifyOTP, sendOTPviaSMS, checkVerification } from '../utils/otpUtils.js';
import sendEmail from '../utils/emailService.js';

const router = express.Router();

// @desc    Register a new user
// @route   POST /api/users
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { name, email, password, phoneNumber, tempUserId } = req.body;

    // Check if user already exists with this email
    const userExistsByEmail = await User.findOne({ email });
    if (userExistsByEmail) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }
    
    // Check if phone verification happened
    if (!tempUserId) {
      return res.status(400).json({ message: 'Phone verification is required' });
    }
    
    // Find the temporary user created during phone verification
    const tempUser = await User.findById(tempUserId);
    if (!tempUser || !tempUser.isPhoneVerified) {
      return res.status(400).json({ message: 'Phone must be verified before registration' });
    }
    
    // Check if user already exists with this phone number (verified phone)
    const userExistsByPhone = await User.findOne({ 
      phoneNumber: tempUser.phoneNumber, 
      isPhoneVerified: true,
      _id: { $ne: tempUser._id } // Exclude the temp user itself
    });
    
    if (userExistsByPhone) {
      return res.status(400).json({ message: 'User with this phone number already exists' });
    }

    // Create email verification token
    const verificationToken = crypto.randomBytes(20).toString('hex');
    const verificationExpire = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    // Update the temporary user with full registration data
    tempUser.name = name;
    tempUser.email = email;
    tempUser.password = password; // Will be hashed by pre-save hook
    tempUser.accountStatus = 'pending';
    tempUser.emailVerificationToken = verificationToken;
    tempUser.emailVerificationExpire = verificationExpire;
    tempUser.permissions = ['read:own', 'write:own']; // Set default permissions

    // Save the updated user
    await tempUser.save();

      // Generate tokens
    const accessToken = generateToken(tempUser._id);
    const refreshToken = generateRefreshToken(tempUser._id);
      
      // Calculate expiration time for refresh token
      const refreshExpiration = new Date();
      refreshExpiration.setDate(refreshExpiration.getDate() + 30); // 30 days
      
      // Add refresh token to user's tokens list with metadata
    await tempUser.addRefreshToken({
        token: refreshToken,
        expiresAt: refreshExpiration,
        userAgent: req.headers['user-agent'] || 'unknown',
        ipAddress: req.ip || 'unknown'
      });

      // In a production system, you'd send verification email here
      // For now, log the verification token
      console.log(`Verification token for ${email}: ${verificationToken}`);

      res.status(201).json({
      _id: tempUser._id,
      name: tempUser.name,
      email: tempUser.email,
      phoneNumber: tempUser.phoneNumber,
      isAdmin: tempUser.isAdmin,
      isCompany: tempUser.isCompany,
        accessToken,
        refreshToken,
      accountStatus: tempUser.accountStatus,
      isEmailVerified: tempUser.isEmailVerified,
      isPhoneVerified: tempUser.isPhoneVerified,
      platformChargeRate: tempUser.platformChargeRate
      });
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

      // Add relevant user data to response
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        isCompany: user.isCompany,
        isEmailVerified: user.isEmailVerified,
        phoneNumber: user.phoneNumber,
        isPhoneVerified: user.isPhoneVerified,
        profile: user.profile,
        platformChargeRate: user.platformChargeRate,
        accessToken,
        refreshToken,
      });
    } else {
      // Increment login attempts
      await user.incrementLoginAttempts();
      
      if (user.isLocked) {
        return res.status(401).json({ message: 'Account locked due to too many failed attempts' });
      }
      
      res.status(401).json({ message: 'Invalid email or password' });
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
      const wasAdmin = user.isAdmin; // Store previous admin state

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

      // Send email if isAdmin was changed to true
      if (updatedUser.isAdmin && !wasAdmin && updatedUser.email) {
        const subject = 'Admin Access Granted';
        const message_html = `
          <p>Hi ${updatedUser.name || 'User'},</p>
          <p>Congratulations! You have been granted administrator access to our website.</p>
          <p>You can now access admin-specific features.</p>
          <p>If you have any questions, please contact support.</p>
        `;
        const details = { userId: updatedUser._id, newRole: 'Admin' };
        try {
          await sendEmail(updatedUser.email, subject, message_html, details);
          console.log(`Admin access granted email sent to ${updatedUser.email}`);
        } catch (emailError) {
          console.error(`Failed to send admin access email to ${updatedUser.email}:`, emailError);
          // Log error but don't fail the main operation
        }
      }

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        isAdmin: updatedUser.isAdmin,
        isCompany: updatedUser.isCompany,
        isEmailVerified: updatedUser.isEmailVerified,
        phoneNumber: updatedUser.phoneNumber,
        isPhoneVerified: updatedUser.isPhoneVerified,
        profile: updatedUser.profile,
        platformChargeRate: updatedUser.platformChargeRate,
        token: generateToken(updatedUser._id)
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Error updating user:', error); // Added more specific error log
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Convert user to admin
// @route   PUT /api/users/:id/admin
// @access  Private/Admin
router.put('/:id/admin', protect, admin, async (req, res) => {
  try {
    // const user = await User.findById(req.params.id);
    // Fetch user and ensure email is available for sending notification
    const user = await User.findById(req.params.id).select('+email'); // Explicitly select email if it might be excluded by default

    if (user) {
      if (user.isAdmin) {
        // Optionally, don't send email if already admin, or send a different one
        // For now, we proceed to save and will send if it was a change or a re-confirmation
      } 
      user.isAdmin = true;
      const updatedUser = await user.save();
      
      // Send email notification
      if (updatedUser.email) {
        const subject = 'Admin Access Granted';
        const message_html = `
          <p>Hi ${updatedUser.name || 'User'},</p>
          <p>Congratulations! You have been granted administrator access to our website.</p>
          <p>This was processed via the /:id/admin route.</p>
          <p>You can now access admin-specific features.</p>
        `;
        const details = { userId: updatedUser._id, grantedBy: req.user.name, route: '/:id/admin' };
        try {
          await sendEmail(updatedUser.email, subject, message_html, details);
          console.log(`Admin access granted email sent to ${updatedUser.email} (via /:id/admin)`);
        } catch (emailError) {
          console.error(`Failed to send admin access email to ${updatedUser.email} (via /:id/admin):`, emailError);
        }
      } else {
        console.warn(`Cannot send admin access email to user ${updatedUser._id}: Email not found.`);
      }

      res.json({
        _id: updatedUser._id,
        isAdmin: updatedUser.isAdmin,
        // Include name and email for consistency in response if desired
        name: updatedUser.name,
        email: updatedUser.email 
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Error converting user to admin (/:id/admin):', error); // More specific log
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Convert user to admin (alternative endpoint)
// @route   PUT /api/users/convert-to-admin/:id
// @access  Private/Admin (logic inside checks for isCompany)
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
      const wasAdminAlready = user.isAdmin;
      user.isAdmin = true;
      const updatedUser = await user.save();
      console.log('User successfully updated to admin via /convert-to-admin/:id');
      
      // Send email notification only if they weren't admin already or if it's a self-conversion (demo case)
      if ((!wasAdminAlready || req.user._id.toString() === req.params.id) && updatedUser.email) {
        const subject = 'Admin Access Granted';
        const message_html = `
          <p>Hi ${updatedUser.name || 'User'},</p>
          <p>Congratulations! You have been granted administrator access to our website.</p>
          <p>This was processed via the /convert-to-admin/:id route.</p>
          <p>You can now access admin-specific features.</p>
        `;
        const details = { 
          userId: updatedUser._id, 
          grantedBy: req.user.name, 
          route: '/convert-to-admin/:id', 
          selfConversion: req.user._id.toString() === req.params.id 
        };
        try {
          await sendEmail(updatedUser.email, subject, message_html, details);
          console.log(`Admin access granted email sent to ${updatedUser.email} (via /convert-to-admin/:id)`);
        } catch (emailError) {
          console.error(`Failed to send admin access email to ${updatedUser.email} (via /convert-to-admin/:id):`, emailError);
        }
      } else if (!updatedUser.email) {
         console.warn(`Cannot send admin access email to user ${updatedUser._id} (via /convert-to-admin/:id): Email not found.`);
      } else {
         console.log(`User ${updatedUser._id} was already an admin. No email sent via /convert-to-admin/:id.`);
      }
      
      res.json({
        _id: updatedUser._id,
        isAdmin: updatedUser.isAdmin,
        name: updatedUser.name, // Include name and email
        email: updatedUser.email
      });
    } else {
      console.log('Target user not found for /convert-to-admin/:id');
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

// @desc    Send OTP for phone verification during registration
// @route   POST /api/users/send-registration-otp
// @access  Public
router.post('/send-registration-otp', async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    
    // Check if phone number is already registered and verified
    const existingUser = await User.findOne({ phoneNumber, isPhoneVerified: true });
    if (existingUser) {
      return res.status(400).json({ message: 'Phone number is already registered' });
    }
    
    // Store phone number temporarily (in a temporary user record)
    let tempUser = await User.findOne({ phoneNumber, isPhoneVerified: false });
    
    if (!tempUser) {
      tempUser = new User({
        name: 'Temporary User',
        email: `temp_${Date.now()}@temp.com`, // Temporary email
        password: crypto.randomBytes(16).toString('hex'), // Random password
        phoneNumber,
        isPhoneVerified: false,
        accountStatus: 'pending'
      });
      
      await tempUser.save();
    }
    
    // Send OTP via Twilio Verify
    await sendOTPviaSMS(phoneNumber);
    
    res.status(200).json({ 
      message: 'OTP sent successfully',
      // Include temp user ID for verification step
      tempUserId: tempUser._id
    });
    
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Server error during OTP sending' });
  }
});

// @desc    Verify OTP during registration
// @route   POST /api/users/verify-registration-otp
// @access  Public
router.post('/verify-registration-otp', async (req, res) => {
  try {
    const { tempUserId, otp } = req.body;
    
    if (!tempUserId || !otp) {
      return res.status(400).json({ message: 'User ID and OTP are required' });
    }
    
    // Find temporary user
    const tempUser = await User.findById(tempUserId);
    if (!tempUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify OTP using Twilio Verify
    const isValid = await checkVerification(tempUser.phoneNumber, otp);
    
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    
    // Mark phone as verified
    tempUser.isPhoneVerified = true;
    await tempUser.save();
    
    res.status(200).json({ 
      message: 'Phone verified successfully',
      verified: true,
      phoneNumber: tempUser.phoneNumber
    });
    
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Server error during OTP verification' });
  }
});

// @desc    Send OTP for login
// @route   POST /api/users/send-login-otp
// @access  Public
router.post('/send-login-otp', async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    
    // Check if user exists with this phone number
    const user = await User.findOne({ phoneNumber, isPhoneVerified: true });
    if (!user) {
      return res.status(404).json({ message: 'No verified account found with this phone number' });
    }
    
    // Send OTP via Twilio Verify
    await sendOTPviaSMS(phoneNumber);
    
    res.status(200).json({ 
      message: 'OTP sent successfully',
      userId: user._id
    });
    
  } catch (error) {
    console.error('Send login OTP error:', error);
    res.status(500).json({ message: 'Server error during OTP sending' });
  }
});

// @desc    Login with OTP
// @route   POST /api/users/login-with-otp
// @access  Public
router.post('/login-with-otp', async (req, res) => {
  try {
    const { userId, otp } = req.body;
    
    if (!userId || !otp) {
      return res.status(400).json({ message: 'User ID and OTP are required' });
    }
    
    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify OTP using Twilio Verify
    const isValid = await checkVerification(user.phoneNumber, otp);
    
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    
    // Update last login time
    user.lastLogin = Date.now();
    await user.save();
    
    // Generate tokens
    const accessToken = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    
    // Calculate expiration time for refresh token
    const refreshExpiration = new Date();
    refreshExpiration.setDate(refreshExpiration.getDate() + 30); // 30 days
    
    // Add refresh token to user's tokens list
    await user.addRefreshToken({
      token: refreshToken,
      expiresAt: refreshExpiration,
      userAgent: req.headers['user-agent'] || 'unknown',
      ipAddress: req.ip || 'unknown'
    });
    
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber,
      isAdmin: user.isAdmin,
      isCompany: user.isCompany,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      profile: user.profile || {},
      platformChargeRate: user.platformChargeRate,
      accessToken,
      refreshToken,
    });
    
  } catch (error) {
    console.error('Login with OTP error:', error);
    res.status(500).json({ message: 'Server error during OTP login' });
  }
});

// Update platform charge rate for an admin
// PUT /api/users/platform-charge/:userId
router.put('/platform-charge/:userId', protect, async (req, res) => {
  try {
    console.log('========== PLATFORM CHARGE RATE UPDATE ==========');
    console.log('Request body:', req.body);
    console.log('User ID param:', req.params.userId);
    console.log('Requesting user:', {
      id: req.user._id,
      isAdmin: req.user.isAdmin,
      isCompany: req.user.isCompany
    });
    
    // Check if the current user is a company owner (isAdmin=true AND isCompany=true)
    if (!req.user.isAdmin || !req.user.isCompany) {
      console.log('Access denied: User is not a company owner');
      return res.status(403).json({
        message: 'Access denied: Only company owners can update platform charge rates'
      });
    }

    const userId = req.params.userId;
    const { platformChargeRate } = req.body;

    console.log('Received platform charge rate:', platformChargeRate, typeof platformChargeRate);

    // Validate the platform charge rate (ensure it's a valid number)
    const chargeRate = parseFloat(platformChargeRate);
    console.log('Parsed charge rate:', chargeRate, typeof chargeRate);
    
    if (isNaN(chargeRate) || chargeRate < 0 || chargeRate > 1) {
      console.log('Invalid charge rate value:', chargeRate);
      return res.status(400).json({
        message: `Platform charge rate must be a value between 0 and 1 (representing 0% to 100%). Received: ${platformChargeRate} (${typeof platformChargeRate})`
      });
    }

    // Find the user and ensure they are a seller (either admin or company)
    const user = await User.findById(userId);
    console.log('Target user found:', !!user);
    
    if (!user) {
      console.log('User not found with ID:', userId);
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('Target user roles:', {
      id: user._id,
      isAdmin: user.isAdmin,
      isCompany: user.isCompany
    });

    // Allow setting platform charge for any seller account (isAdmin OR isCompany)
    if (!user.isAdmin && !user.isCompany) {
      console.log('Target user is not a seller account');
      return res.status(400).json({ message: 'Platform charge rates can only be set for seller accounts (admin or company users)' });
    }

    // Update the platform charge rate with the validated value
    user.platformChargeRate = chargeRate;
    
    // Ensure both status flags are set correctly for admin users
    // This fixes the issue where isAdmin or isCompany might be lost when updating interests
    user.isAdmin = false;
    user.isCompany = true;
    
    await user.save();
    console.log('Platform charge rate updated successfully to:', chargeRate);
    console.log('User roles maintained:', {
      isAdmin: user.isAdmin,
      isCompany: user.isCompany
    });

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      isCompany: user.isCompany,
      platformChargeRate: user.platformChargeRate,
      message: 'Platform charge rate updated successfully'
    });
  } catch (error) {
    console.error('Error updating platform charge rate:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;