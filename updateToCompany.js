import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// MongoDB connection string - using the same one from the application
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://himanshu:FiiGVU6NqpzzD8Q4@sher.svcm4sg.mongodb.net/n_tan?retryWrites=true&w=majority&appName=Sher';

const updateUserToCompany = async () => {
  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB!');
    
    // Get the User collection directly without using the model
    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');
    
    // Find the user by email
    const targetEmails = ['owner@company.com', 'company@example.com']; // Try both emails
    
    for (const email of targetEmails) {
      console.log(`Looking for user with email: ${email}`);
      const user = await usersCollection.findOne({ email });
      
      if (user) {
        console.log(`Found user: ${user._id}, name: ${user.name}`);
        
        // Update the user to be company and admin
        const result = await usersCollection.updateOne(
          { _id: user._id },
          { 
            $set: { 
              isCompany: true,
              isAdmin: true,
              // Set additional fields that may be needed
              accountStatus: 'active',
              isEmailVerified: true
            } 
          }
        );
        
        console.log(`Update result: ${result.modifiedCount} document(s) modified`);
        console.log('User updated successfully!');
        console.log(`Use these credentials to log in:`);
        console.log(`Email: ${email}`);
        console.log(`Password: Use your existing password`);
      } else {
        console.log(`No user found with email: ${email}`);
      }
    }
    
    // List all users to verify
    console.log('\nAll users in the database:');
    const allUsers = await usersCollection.find({}).toArray();
    allUsers.forEach(user => {
      console.log(`ID: ${user._id}, Email: ${user.email}, Name: ${user.name}, isAdmin: ${user.isAdmin}, isCompany: ${user.isCompany}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Close the connection
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
};

// Run the function
updateUserToCompany(); 