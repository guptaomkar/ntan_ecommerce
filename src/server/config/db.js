import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    // Use MONGO_URI for consistency with environment variables
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/ntan';
    const conn = await mongoose.connect(mongoUri, {
      // Options are now included by default in mongoose 6+
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;