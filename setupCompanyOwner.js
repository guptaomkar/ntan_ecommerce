/**
 * One-time setup script to create a company owner account in MongoDB
 * 
 * This script will:
 * 1. Delete all existing MongoDB data (optional)
 * 2. Create a company owner account with predefined credentials
 * 
 * Run with: node setupCompanyOwner.js
 * 
 * Environment variables:
 * - CLEAR_DATABASE: Set to 'true' to clear all collections (default: false)
 * - COMPANY_OWNER_EMAIL: Email for company owner (default: owner@company.com) 
 * - COMPANY_OWNER_PASSWORD: Password for company owner (default: company123)
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import fs from 'fs';

// Load environment variables
dotenv.config();

// Directory setup for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Get MongoDB connection string
const MONGODB_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb+srv://himanshu:FiiGVU6NqpzzD8Q4@sher.svcm4sg.mongodb.net/n_tan?retryWrites=true&w=majority&appName=Sherdb';

// Company owner constants
const COMPANY_OWNER_EMAIL = process.env.COMPANY_OWNER_EMAIL || 'owner@company.com';
const COMPANY_OWNER_PASSWORD = process.env.COMPANY_OWNER_PASSWORD || 'company123';
const SHOULD_CLEAR_DATABASE = process.env.CLEAR_DATABASE === 'true' || false;

// Connect to MongoDB
console.log('Connecting to MongoDB...');
mongoose.connect(MONGODB_URI)
  .then(() => setup())
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Define user schema (simplified version of the actual userModel.js)
const userSchema = new mongoose.Schema({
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
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  isCompany: {
    type: Boolean,
    default: false
  }
});

// Register model (only if it doesn't exist)
const User = mongoose.models.User || mongoose.model('User', userSchema);

async function setup() {
  try {
    // Clear database if requested
    if (SHOULD_CLEAR_DATABASE) {
      console.log('Clearing database...');
      const collections = mongoose.connection.collections;
      for (const collectionName in collections) {
        await collections[collectionName].deleteMany({});
      }
      console.log('Database cleared successfully');
    }

    // Check if company owner already exists
    console.log(`Checking if company owner (${COMPANY_OWNER_EMAIL}) already exists...`);
    const existingOwner = await User.findOne({ email: COMPANY_OWNER_EMAIL });
    
    if (existingOwner) {
      console.log('Company owner already exists:', existingOwner._id);
      console.log('Email:', existingOwner.email);
      console.log('Name:', existingOwner.name);
      console.log('isAdmin:', existingOwner.isAdmin);
      console.log('isCompany:', existingOwner.isCompany);
      
      // Update owner attributes if needed
      if (!existingOwner.isAdmin || !existingOwner.isCompany) {
        console.log('Updating company owner privileges...');
        existingOwner.isAdmin = true;
        existingOwner.isCompany = true;
        await existingOwner.save();
        console.log('Company owner privileges updated successfully');
      }
    } else {
      // Create company owner account
      console.log('Creating company owner account...');
      
      // Hash password
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash(COMPANY_OWNER_PASSWORD, salt);
      
      const companyOwner = new User({
        name: 'Company Owner',
        email: COMPANY_OWNER_EMAIL,
        password: hashedPassword,
        isAdmin: true,
        isCompany: true
      });
      
      const savedOwner = await companyOwner.save();
      console.log('Company owner created successfully with ID:', savedOwner._id);
    }
    
    // Create a .env file with company owner credentials if it doesn't exist
    const envFilePath = resolve(__dirname, '.env');
    if (!fs.existsSync(envFilePath)) {
      console.log('Creating .env file with company owner credentials...');
      const envContent = `COMPANY_OWNER_EMAIL=${COMPANY_OWNER_EMAIL}
COMPANY_OWNER_PASSWORD=${COMPANY_OWNER_PASSWORD}
`;
      fs.writeFileSync(envFilePath, envContent);
      console.log('.env file created successfully');
    }
    
    console.log('\nSetup completed successfully!');
    console.log('------------------------------');
    console.log(`Company Owner Email: ${COMPANY_OWNER_EMAIL}`);
    console.log(`Company Owner Password: ${COMPANY_OWNER_PASSWORD}`);
    console.log('\nYou can now log in with these credentials to access the company dashboard.');
    
    mongoose.disconnect();
  } catch (error) {
    console.error('Setup failed:', error);
    mongoose.disconnect();
    process.exit(1);
  }
} 