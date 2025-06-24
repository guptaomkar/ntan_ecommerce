/**
 * Script to clear all MongoDB collections
 * 
 * Run with: node clearDatabase.js
 * 
 * WARNING: This will permanently delete all data in the database.
 * Use with caution, especially in production environments.
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import readline from 'readline';

// Load environment variables
dotenv.config();

// Get MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://himanshu:FiiGVU6NqpzzD8Q4@sher.svcm4sg.mongodb.net/n_tan?retryWrites=true&w=majority&appName=Sherdb';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Ask for confirmation before proceeding
rl.question('WARNING: This will delete all data in the database. Are you sure? (yes/no): ', (answer) => {
  if (answer.toLowerCase() === 'yes') {
    clearDatabase();
  } else {
    console.log('Operation cancelled.');
    rl.close();
    process.exit(0);
  }
});

async function clearDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    
    console.log('Connected to MongoDB. Clearing all collections...');
    
    // Get all collection names
    const collections = mongoose.connection.collections;
    let clearedCollections = 0;
    
    // Loop through collections and delete all documents
    for (const collectionName in collections) {
      try {
        const collection = collections[collectionName];
        const result = await collection.deleteMany({});
        console.log(`Cleared collection "${collectionName}" - deleted ${result.deletedCount} documents`);
        clearedCollections++;
      } catch (error) {
        console.error(`Failed to clear collection "${collectionName}":`, error.message);
      }
    }
    
    console.log(`\nOperation completed. Cleared ${clearedCollections} collections.`);
    
    // Disconnect from MongoDB
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
    
    rl.close();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
} 