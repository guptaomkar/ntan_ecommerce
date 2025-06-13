import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import connectDB from './config/db.js';
import { companyOwnerBypass } from './middleware/companyOwnerMiddleware.js';

// Memory usage monitoring and optimization
const memoryMonitoring = setInterval(() => {
  const memUsage = process.memoryUsage();
  const memoryUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const memoryTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
  
  console.log(`Memory usage: ${memoryUsedMB}MB / ${memoryTotalMB}MB`);
  
  // If memory usage gets too high, suggest garbage collection
  if (memoryUsedMB > 400) { // Approaching Render's free tier limit
    console.log('Memory usage high, suggesting garbage collection');
    if (global.gc) {
      global.gc();
      console.log('Garbage collection completed');
    }
  }
}, 60000); // Check every minute

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

// Define possible .env file paths
const standardEnvPath = path.resolve(rootDir, '.env');
const alternateEnvPath = path.resolve(rootDir, 'cUsersHimanDownloadsContract---------------------------------depc_w_f.env');

// Check which .env file exists and load it
let envPath = standardEnvPath;
if (!fs.existsSync(standardEnvPath) && fs.existsSync(alternateEnvPath)) {
  console.log('Using alternate .env file path');
  envPath = alternateEnvPath;
}

// Load environment variables from the detected path
dotenv.config({ path: envPath });

// Import route files
import userRoutes from './routes/userRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRequestRoutes from './routes/adminRequestRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import panCardRoutes from './routes/panCardRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';

// Try to connect to MongoDB, but continue if it fails
try {
  await connectDB();
  console.log('MongoDB connected successfully');
} catch (error) {
  console.error('MongoDB connection error:', error.message);
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: Cannot start production server without database connection');
    process.exit(1);
  }
  console.log('Continuing without database connection (development mode)');
}

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Apply company owner middleware to all routes
// This must come before any route handlers
app.use(companyOwnerBypass);

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin-requests', adminRequestRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/pancard', panCardRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/reviews', reviewRoutes);

// Add a debug route for reviews
app.get('/api/debug/reviews/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const mongoose = await import('mongoose');
    const Review = mongoose.default.model('Review');
    
    const reviews = await Review.find({ product: productId })
      .sort({ createdAt: -1 })
      .populate('user', 'name');
      
    res.json({
      count: reviews.length,
      reviews: reviews
    });
  } catch (error) {
    console.error('Debug route error:', error);
    res.status(500).json({ error: error.message });
  }
});

// For production: Serve React frontend
if (process.env.NODE_ENV === 'production') {
  // Serve static files from dist directory
  app.use(express.static(path.join(__dirname, '../../dist')));
  
  // Serve the index.html for any route not handled by API endpoints
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '../../', 'dist', 'index.html'));
  });
}

// Basic route for testing
app.get('/api/test', (req, res) => {
  res.json({ message: 'API is working!' });
});

// Health check endpoint for Render
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  // Log detailed error information
  console.error('Error Handler:', {
    message: err.message,
    url: req.originalUrl,
    method: req.method,
    body: req.body,
    query: req.query,
    headers: req.headers,
    stack: err.stack
  });
  
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

// Import route debugger in development mode
if (process.env.NODE_ENV !== 'production') {
  import('./utils/routeDebugger.js')
    .then(module => {
      const logRoutes = module.default;
      logRoutes(app);
    })
    .catch(err => console.error('Could not load route debugger:', err));
}

const PORT = process.env.PORT || 5000;

// Import mongoose for connection status check
const mongoosePromise = import('mongoose').then(module => module.default);

app.listen(PORT, async () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  try {
    const mongoose = await mongoosePromise;
    console.log(`MongoDB connection status: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
  } catch (error) {
    console.log('Could not check MongoDB connection status');
  }
});

export default app;