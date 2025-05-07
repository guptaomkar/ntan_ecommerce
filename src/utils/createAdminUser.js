/**
 * Utility script to create a properly configured admin user
 * 
 * This script checks if a user exists and updates it with proper admin permissions
 * It sets both isAdmin and isCompany flags to true to ensure full access
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce';

// User model (create a temporary version matching the real one)
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  isAdmin: Boolean,
  isCompany: Boolean,
});

// Add password hashing (same as in the real User model)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);

// Configuration for admin user
const adminUser = {
  name: 'Admin User',
  email: 'admin@example.com',
  password: 'Admin123!',
  isAdmin: true,
  isCompany: true,
};

// Connect to database and create/update admin user
async function createAdminUser() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    
    console.log('Connected to MongoDB');
    
    // Check if the admin user already exists
    let user = await User.findOne({ email: adminUser.email });
    
    if (user) {
      console.log('Admin user already exists. Updating permissions...');
      
      // Update the user with admin privileges
      user.isAdmin = true;
      user.isCompany = true;
      
      await user.save();
      console.log('Admin permissions updated successfully');
    } else {
      console.log('Creating new admin user...');
      
      // Create a new admin user
      user = new User(adminUser);
      
      await user.save();
      console.log('Admin user created successfully');
    }
    
    // Print the updated user details
    console.log('Admin user details:');
    console.log(`- ID: ${user._id}`);
    console.log(`- Name: ${user.name}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Admin Status: ${user.isAdmin ? 'Yes' : 'No'}`);
    console.log(`- Company Status: ${user.isCompany ? 'Yes' : 'No'}`);
    
    console.log('\nYou can now log in with:');
    console.log(`Email: ${adminUser.email}`);
    console.log(`Password: ${adminUser.password}`);
    
    mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Run the function
createAdminUser(); 