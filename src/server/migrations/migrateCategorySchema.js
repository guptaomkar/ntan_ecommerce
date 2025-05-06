/**
 * Migration script to update existing categories with the new schema
 * 
 * This script:
 * 1. Connects to MongoDB
 * 2. Updates existing categories to use the new schema (companyId → user field)
 * 3. Ensures each category has a valid user ID
 * 
 * Run this with: node src/server/migrations/migrateCategorySchema.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ntan')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Define schemas
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  image: { type: String, default: "/placeholder.svg" },
  bannerImage: { type: String, default: "/placeholder.svg" },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isPublished: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Category = mongoose.model('Category', categorySchema);

// Function to run the migration
const migrateCategories = async () => {
  try {
    console.log('Starting category schema migration...');
    
    // Find all categories
    const categories = await Category.find({});
    console.log(`Found ${categories.length} categories to migrate`);
    
    // Update each category
    let updated = 0;
    for (const category of categories) {
      let shouldUpdate = false;
      
      // Add user field if missing
      if (!category.user && category.companyId) {
        category.user = category.companyId;
        shouldUpdate = true;
        console.log(`Setting user field from companyId for category "${category.name}" (${category._id})`);
      } 
      
      // If no valid user/companyId, assign to the first admin user
      if (!category.user) {
        // Find an admin user
        const User = mongoose.model('User');
        const adminUser = await User.findOne({ isAdmin: true });
        
        if (adminUser) {
          category.user = adminUser._id;
          shouldUpdate = true;
          console.log(`Assigning category "${category.name}" (${category._id}) to admin user ${adminUser._id}`);
        } else {
          console.warn(`Warning: No admin user found to assign category "${category.name}" (${category._id})`);
        }
      }
      
      // Update placeholder images
      if (category.image && (
          category.image.includes('via.placeholder.com') || 
          !category.image.startsWith('http')
      )) {
        category.image = "/placeholder.svg";
        shouldUpdate = true;
      }
      
      if (category.bannerImage && (
          category.bannerImage.includes('via.placeholder.com') || 
          !category.bannerImage.startsWith('http')
      )) {
        category.bannerImage = "/placeholder.svg";
        shouldUpdate = true;
      }
      
      // Save the updated category
      if (shouldUpdate) {
        await category.save();
        updated++;
      }
    }
    
    console.log(`Migration completed. Updated ${updated} categories.`);
    
    // Create index for the new user field
    await Category.collection.createIndex({ user: 1 });
    await Category.collection.createIndex({ name: 1, user: 1 }, { unique: true });
    console.log('Created indexes on the Category collection');
    
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    // Close the database connection
    await mongoose.connection.close();
    console.log('Closed MongoDB connection');
  }
};

// Run the migration
migrateCategories(); 