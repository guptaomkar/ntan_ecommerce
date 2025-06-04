import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Product from './productModel.js';

// Define cart item schema
const cartItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'Product',
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1,
  },
  color: String,
  size: String,
  variant: String,
}, {
  timestamps: true
});

// Enhanced profile schema with more fields for scaling
const profileSchema = new mongoose.Schema({
  address: String,
  city: String,
  state: String,
  zipCode: String,
  country: String,
  avatar: String,
  bio: String,
  website: String,
  socialLinks: {
    facebook: String,
    twitter: String,
    instagram: String,
    linkedin: String,
  },
  preferences: {
    newsletter: {
      type: Boolean,
      default: true
    },
    marketing: {
      type: Boolean,
      default: true
    },
    notifications: {
      type: Boolean,
      default: true
    }
  }
});

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true // Added index for faster lookups
    },
    password: {
      type: String,
      required: true,
      minlength: 6
    },
    phoneNumber: {
      type: String,
      unique: true,
      sparse: true // Allows null values to not violate unique constraint
    },
    phoneVerificationOTP: {
      type: String
    },
    phoneVerificationExpire: Date,
    isPhoneVerified: {
      type: Boolean,
      default: false,
      index: true // Added index for verification queries
    },
    isAdmin: {
      type: Boolean,
      default: false,
      index: true // Added index for role-based queries
    },
    isCompany: {
      type: Boolean,
      default: false,
      index: true // Added index for role-based queries
    },
    // Add platform charge rate for admin users
    platformChargeRate: {
      type: Number,
      default: 0.05, // Default 5% platform fee
      min: 0,
      max: 1 // Representing 0% to 100% as decimal
    },
    profile: profileSchema,
    // Add cart field to user schema
    cart: [cartItemSchema],
    lastLogin: {
      type: Date,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    isLocked: {
      type: Boolean,
      default: false,
    },
    accountStatus: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'pending'],
      default: 'active',
      index: true // Added index for status-based queries
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    emailVerificationToken: String,
    emailVerificationExpire: Date,
    isEmailVerified: {
      type: Boolean,
      default: false,
      index: true // Added index for verification queries
    },
    twoFactorSecret: String,
    isTwoFactorEnabled: {
      type: Boolean,
      default: false
    },
    refreshTokens: [{
      token: String,
      expiresAt: Date,
      createdAt: {
        type: Date,
        default: Date.now
      },
      userAgent: String,
      ipAddress: String
    }],
    // Track permissions separately from roles for more fine-grained control
    permissions: [String],
    // Store user's created date
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
  }
);

// Index for faster login
userSchema.index({ email: 1, accountStatus: 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }

  try {
    // Generate salt with cost factor 12
    const salt = await bcrypt.genSalt(12);
    // Hash password
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Method to increase login attempts
userSchema.methods.incrementLoginAttempts = async function () {
  this.loginAttempts += 1;

  // Lock account after 5 failed attempts or dynamic value from config
  const maxAttempts = process.env.MAX_LOGIN_ATTEMPTS ? parseInt(process.env.MAX_LOGIN_ATTEMPTS) : 5;
  if (this.loginAttempts >= maxAttempts) {
    this.isLocked = true;
  }

  return this.save();
};

// Method to reset login attempts
userSchema.methods.resetLoginAttempts = async function () {
  this.loginAttempts = 0;
  this.lastLogin = Date.now();
  return this.save();
};

// Method to check user role more accurately
userSchema.methods.hasRole = function(role) {
  if (role === 'admin') return this.isAdmin;
  if (role === 'company') return this.isCompany;
  return role === 'user'; // Default role is user
};

// Method to check if user has a specific permission
userSchema.methods.hasPermission = function(permission) {
  return this.permissions.includes(permission);
};

// Method to store refresh token
userSchema.methods.addRefreshToken = async function(tokenData) {
  // Cap max number of stored refresh tokens per user to prevent DB flooding
  const MAX_TOKENS = 5;
  
  // Remove oldest tokens if exceeding limit
  if (this.refreshTokens && this.refreshTokens.length >= MAX_TOKENS) {
    this.refreshTokens = this.refreshTokens
      .sort((a, b) => b.createdAt - a.createdAt) // Sort newest first
      .slice(0, MAX_TOKENS - 1); // Keep only the newest tokens minus 1 (for the new one)
  }
  
  this.refreshTokens.push(tokenData);
  return this.save();
};

// Method to revoke refresh token
userSchema.methods.removeRefreshToken = async function(tokenToRemove) {
  this.refreshTokens = this.refreshTokens.filter(
    tokenObj => tokenObj.token !== tokenToRemove
  );
  return this.save();
};

// Method to clean expired refresh tokens
userSchema.methods.cleanExpiredRefreshTokens = async function() {
  const now = new Date();
  this.refreshTokens = this.refreshTokens.filter(
    tokenObj => new Date(tokenObj.expiresAt) > now
  );
  return this.save();
};

// Cart methods
// Method to add item to cart
userSchema.methods.addToCart = async function(productId, quantity = 1, color = null, size = null) {
  try {
    const product = await Product.findById(productId);
    
    if (!product) {
      throw new Error('Product not found');
    }
    
    // Check if product already exists in cart
    const existingCartItemIndex = this.cart.findIndex(item => 
      item.product.toString() === productId && 
      item.color === color && 
      item.size === size
    );
    
    if (existingCartItemIndex > -1) {
      // Update quantity if product exists
      this.cart[existingCartItemIndex].quantity += quantity;
    } else {
      // Add new product to cart
      this.cart.push({
        product: productId,
        quantity,
        color,
        size
      });
    }
    
    return this.save();
  } catch (error) {
    throw error;
  }
};

// Method to update cart item quantity
userSchema.methods.updateCartQuantity = async function(itemId, quantity) {
  try {
    const cartItem = this.cart.id(itemId);
    
    if (!cartItem) {
      throw new Error('Cart item not found');
    }
    
    cartItem.quantity = quantity;
    return this.save();
  } catch (error) {
    throw error;
  }
};

// Method to remove item from cart
userSchema.methods.removeFromCart = async function(itemId) {
  try {
    this.cart.pull({ _id: itemId });
    return this.save();
  } catch (error) {
    throw error;
  }
};

const User = mongoose.model('User', userSchema);

export default User;