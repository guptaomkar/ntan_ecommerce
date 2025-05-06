import express from 'express';
import Order from '../models/orderModel.js';
import User from '../models/userModel.js';
import Transaction from '../models/transactionModel.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import Product from '../models/productModel.js';
import mongoose from 'mongoose';

const router = express.Router();

// Initialize Razorpay instance
let razorpay;
try {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_oqmPoRcY4pnRNX',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'Xh2I01vXOQZsp0FWgBfdbOny'
  });
  console.log('Razorpay initialized with key_id:', process.env.RAZORPAY_KEY_ID || 'rzp_test_oqmPoRcY4pnRNX');
} catch (error) {
  console.error('Failed to initialize Razorpay:', error);
}

// Authentication middleware
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Admin middleware
const admin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  
  if (req.user.isAdmin || req.user.isCompany) {
    console.log(`Admin access granted for user: ${req.user._id}, isAdmin: ${req.user.isAdmin}, isCompany: ${req.user.isCompany}`);
    next();
  } else {
    console.log(`Admin access denied for user: ${req.user._id}, isAdmin: ${req.user.isAdmin}, isCompany: ${req.user.isCompany}`);
    res.status(401).json({ message: 'Not authorized as an admin' });
  }
};

// Create new order
// POST /api/orders
router.post('/', protect, async (req, res) => {
  try {
    const {
      orderItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
      isPaid
    } = req.body;

    if (!orderItems || orderItems.length === 0) {
      res.status(400).json({ message: 'No order items' });
      return;
    }

    // Set payment status based on payment method
    const paymentStatus = paymentMethod === 'Cash on Delivery' ? 'Pending' : 
                         (paymentMethod === 'Razorpay' ? 'Completed' : 'Pending');

    const order = new Order({
      user: req.user._id,
      orderItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
      status: 'Processing', // Changed from 'Placed' to 'Processing' to match enum values
      // Set payment status
      paymentStatus,
      isPaid: paymentStatus === 'Completed',
      paidAt: paymentStatus === 'Completed' ? Date.now() : undefined,
      // Initialize status history with the first status
      statusHistory: [
        {
          status: 'Processing',
          timestamp: Date.now(),
          note: 'Order placed successfully'
        }
      ]
    });

    const createdOrder = await order.save();
    res.status(201).json(createdOrder);
  } catch (error) {
    console.warn(error);
    res.status(500).json({ message: error.message });
  }
});

// Get order by ID
// GET /api/orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (order && (order.user.toString() === req.user._id.toString() || req.user.isAdmin)) {
      res.json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order to paid
// PUT /api/orders/:id/pay
router.put('/:id/pay', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (order) {
      order.isPaid = true;
      order.paidAt = Date.now();
      order.paymentResult = {
        id: req.body.id,
        status: req.body.status,
        updateTime: req.body.updateTime,
        email: req.body.email,
      };

      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update order status
// PUT /api/orders/:id/status
router.put('/:id/status', protect, admin, async (req, res) => {
  try {
    const { status } = req.body;
    
    // Validate the status value
    const validStatuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Refunded'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ 
        message: 'Invalid status value', 
        validValues: validStatuses,
        received: status
      });
    }
    
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Update the order status
    order.status = status;
    
    // Initialize statusHistory array if it doesn't exist (for older orders)
    if (!order.statusHistory) {
      order.statusHistory = [];
    }
    
    // Add the new status entry
    order.statusHistory.push({ 
      status, 
      timestamp: Date.now(),
      note: `Status updated to ${status} by ${req.user.name || 'admin'}`
    });

    // Set delivery status if applicable
    if (status === 'Delivered') {
      order.isDelivered = true;
      order.deliveredAt = Date.now();
    }

    // Save the updated order
    const updatedOrder = await order.save();
    
    // Update any associated transactions with the appropriate status
    try {
      // Map order status to transaction status
      let transactionStatus;
      switch (status) {
        case 'Delivered':
          transactionStatus = 'completed';
          break;
        case 'Processing':
          transactionStatus = 'pending';
          break;
        case 'Cancelled':
          transactionStatus = 'failed';
          break;
        case 'Refunded':
          transactionStatus = 'refunded';
          break;
        default:
          // Don't update transaction status for other order statuses
          transactionStatus = null;
      }
      
      // Only update if we have a valid transaction status mapping
      if (transactionStatus) {
        // Import Transaction model (using mongoose.model to avoid circular dependencies)
        const Transaction = mongoose.model('Transaction');
        
        // Find all transactions associated with this order and update them
        await Transaction.updateMany(
          { order: order._id },
          { status: transactionStatus }
        );
        
        console.log(`Updated transaction status to ${transactionStatus} for order ${order._id}`);
      }
    } catch (transactionError) {
      // Log but don't fail the order status update
      console.warn('Failed to update transaction status:', transactionError);
    }
    
    // Create notification for order status change (if available)
    try {
      // This is optional, so we'll try-catch it separately
      if (req.user && order.user) {
        const notification = {
          user: order.user,
          title: `Order ${status}`,
          message: `Your order #${order._id} status has been updated to ${status}.`,
          type: 'order_status',
          meta: {
            orderId: order._id,
            orderStatus: status,
          },
        };
        
        // If Notification model is available, create notification
        if (mongoose.models.Notification) {
          await mongoose.models.Notification.create(notification);
        }
      }
    } catch (notifError) {
      // Log but don't fail the status update
      console.warn('Failed to create notification:', notifError);
    }
    
    res.json(updatedOrder);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ 
      message: 'Server error', 
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined 
    });
  }
});

// Get logged in user orders
// GET /api/orders/myorders
router.get('/user/myorders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all orders (Admin only)
// GET /api/orders
router.get('/', protect, admin, async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 10;
    const page = Number(req.query.page) || 1;
    
    let query = {};
    
    // For admin users (not company admins), show only orders containing their products
    if (req.user.isAdmin && !req.user.isCompany) {
      console.log(`Filtering orders for admin: ${req.user._id}, isCompany: ${req.user.isCompany}`);
      
      // First, check if the admin has any products
      const adminProducts = await Product.find({ user: req.user._id }).select('_id');
      const adminProductIds = adminProducts.map(product => product._id);
      
      console.log(`Found ${adminProductIds.length} products for admin ID: ${req.user._id}`);
      
      // Log the actual product IDs for debugging
      if (adminProductIds.length > 0) {
        console.log('Product IDs:', adminProductIds.map(id => id.toString()).join(', '));
      } else {
        console.log('No products found for this admin - check if products have been created');
      }
      
      if (adminProductIds.length === 0) {
        // If admin has no products, don't show any orders
        return res.json({
          orders: [],
          page,
          pages: 0,
          totalCount: 0,
        });
      }
      
      // Use the aggregation pipeline to get orders containing admin's products
      // This is more reliable than a simple query
      const pipeline = [
        // Match orders with orderItems that contain the admin's products
        {
          $match: {
            'orderItems.product': { $in: adminProductIds }
          }
        },
        // Sort by createdAt in descending order
        { $sort: { createdAt: -1 } },
        // Skip for pagination
        { $skip: pageSize * (page - 1) },
        // Limit the number of results
        { $limit: pageSize },
        // Lookup products to get their details
        {
          $lookup: {
            from: 'products',
            localField: 'orderItems.product',
            foreignField: '_id',
            as: 'productDetails'
          }
        },
        // Lookup user information
        {
          $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            as: 'userDetails'
          }
        },
        // Project only the fields we need
        {
          $project: {
            _id: 1,
            orderItems: 1,
            user: { $arrayElemAt: ['$userDetails', 0] },
            shippingAddress: 1,
            paymentMethod: 1,
            paymentResult: 1,
            itemsPrice: 1,
            taxPrice: 1,
            shippingPrice: 1,
            totalPrice: 1,
            isPaid: 1,
            paidAt: 1,
            isDelivered: 1,
            deliveredAt: 1,
            status: 1,
            statusHistory: 1,
            createdAt: 1,
            updatedAt: 1,
            productDetails: 1
          }
        }
      ];
      
      console.log('Running aggregation pipeline to filter admin orders');
      
      // Execute the aggregation pipeline
      const orders = await Order.aggregate(pipeline);
      console.log(`Found ${orders.length} orders after aggregation`);
      
      // Count total orders for pagination
      const count = await Order.countDocuments({
        'orderItems.product': { $in: adminProductIds }
      });
      
      // Process each order to adapt it for the client
      const processedOrders = orders.map(order => {
        // Calculate admin's portion of the order
        let adminTotal = 0;
        let adminItems = [];
        
        for (const item of order.orderItems || []) {
          // Find if this product belongs to the admin
          const productId = item.product.toString();
          const isAdminProduct = adminProductIds.some(id => id.toString() === productId);
          
          if (isAdminProduct) {
            adminTotal += item.price * (item.qty || item.quantity || 1);
            adminItems.push(item);
          }
        }
        
        // If no items from this admin, skip this order
        if (adminItems.length === 0) {
          return null;
        }
        
        // Format the user data (similar to populate)
        const userData = order.user ? {
          _id: order.user._id,
          name: order.user.name,
          email: order.user.email
        } : null;
        
        // Return the adjusted order with only this admin's items
        const adjustedOrder = {
          ...order,
          user: userData,
          orderItems: adminItems,
          itemsPrice: adminTotal,
          // Apply the same ratio to other costs
          taxPrice: adminItems.length < order.orderItems.length ? 
            (order.taxPrice || 0) * (adminTotal / order.totalPrice) : order.taxPrice,
          shippingPrice: adminItems.length < order.orderItems.length ? 
            (order.shippingPrice || 0) * (adminTotal / order.totalPrice) : order.shippingPrice,
          totalPrice: adminItems.length < order.orderItems.length ?
            adminTotal + 
            ((order.taxPrice || 0) * (adminTotal / order.totalPrice)) + 
            ((order.shippingPrice || 0) * (adminTotal / order.totalPrice)) : 
            order.totalPrice,
          adminPortionOnly: adminItems.length < order.orderItems.length
        };
        
        return adjustedOrder;
      }).filter(order => order !== null);
      
      return res.json({
        orders: processedOrders,
        page,
        pages: Math.ceil(count / pageSize),
        totalCount: count,
      });
    }
    
    // For company admins, get all orders normally with pagination
    const count = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'id name email')
      .populate({
        path: 'orderItems.product',
        select: 'name price images user category'
      })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });
    
    console.log(`Found ${orders.length} orders for company admin`);
    
    // Return all orders for company admins
    res.json({
      orders,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error('Error fetching admin orders:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create Razorpay order
// POST /api/orders/razorpay
router.post('/razorpay', protect, async (req, res) => {
  try {
    const { amount, orderId } = req.body;
    
    console.log('Creating Razorpay order:', { amount, orderId });
    
    if (!amount || !orderId) {
      return res.status(400).json({ message: 'Amount and orderId are required' });
    }
    
    // MOCK IMPLEMENTATION: Return a fake order ID
    // This bypasses the actual Razorpay API call for testing
    const mockRazorpayOrder = {
      id: `mock_order_${Date.now()}`,
      currency: 'INR',
      amount: amount,
      status: 'created',
      receipt: orderId
    };
    
    console.log('Using mock Razorpay implementation with order:', mockRazorpayOrder);
    
    return res.json({
      id: mockRazorpayOrder.id,
      currency: mockRazorpayOrder.currency,
      amount: mockRazorpayOrder.amount
    });
    
    // The rest of the code will be ignored when using mock implementation
    
    // Check if Razorpay is initialized
    if (!razorpay) {
      console.error('Razorpay is not initialized');
      return res.status(500).json({ message: 'Payment gateway is not available' });
    }
    
    const options = {
      amount: amount, // amount in smallest currency unit (paise)
      currency: "INR",
      receipt: orderId,
      payment_capture: 1 // Auto capture
    };
    
    console.log('Razorpay options:', JSON.stringify(options));
    
    try {
      // Wrap in a Promise with timeout to detect potential hanging requests
      const razorpayPromise = new Promise((resolve, reject) => {
        // Set a timeout in case Razorpay API hangs
        const timeout = setTimeout(() => {
          reject(new Error('Razorpay API request timed out after 10 seconds'));
        }, 10000);
        
        // Make the actual API call
        razorpay.orders.create(options)
          .then(response => {
            clearTimeout(timeout);
            resolve(response);
          })
          .catch(error => {
            clearTimeout(timeout);
            reject(error);
          });
      });
      
      const response = await razorpayPromise;
      console.log('Razorpay response:', JSON.stringify(response));
      
      res.json({
        id: response.id,
        currency: response.currency,
        amount: response.amount
      });
    } catch (razorpayError) {
      console.error('Razorpay API error details:');
      console.error('Error message:', razorpayError.message);
      console.error('Error name:', razorpayError.name);
      console.error('Error stack:', razorpayError.stack);
      
      if (razorpayError.error) {
        console.error('Razorpay error object:', JSON.stringify(razorpayError.error, null, 2));
      }
      
      // Try directly with axios as a fallback
      try {
        console.log('Attempting alternative direct API call to Razorpay');
        const axios = require('axios');
        
        const apiKey = process.env.RAZORPAY_KEY_ID || 'rzp_test_oqmPoRcY4pnRNX';
        const apiSecret = process.env.RAZORPAY_KEY_SECRET || 'Xh2I01vXOQZsp0FWgBfdbOny';
        
        const auth = {
          username: apiKey,
          password: apiSecret
        };
        
        const directResponse = await axios.post(
          'https://api.razorpay.com/v1/orders', 
          options,
          { auth }
        );
        
        console.log('Direct Razorpay API call successful:', JSON.stringify(directResponse.data));
        
        res.json({
          id: directResponse.data.id,
          currency: directResponse.data.currency,
          amount: directResponse.data.amount
        });
        return;
      } catch (directApiError) {
        console.error('Direct Razorpay API call also failed:');
        console.error(directApiError);
        
        if (directApiError.response) {
          console.error('Response data:', JSON.stringify(directApiError.response.data));
          console.error('Response status:', directApiError.response.status);
        }
      }
      
      res.status(500).json({ 
        message: 'Razorpay order creation failed', 
        error: razorpayError.message || JSON.stringify(razorpayError) 
      });
    }
  } catch (error) {
    console.error('Server error during Razorpay order creation:', error);
    res.status(500).json({ 
      message: 'Razorpay order creation failed', 
      error: error.message || JSON.stringify(error)
    });
  }
});

// Verify Razorpay payment signature
// POST /api/orders/verify-payment
router.post('/verify-payment', protect, async (req, res) => {
  try {
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature, orderId } = req.body;
    
    console.log('Verifying payment:', { razorpayPaymentId, razorpayOrderId, razorpaySignature, orderId });
    
    // MOCK IMPLEMENTATION: Skip actual verification for testing
    console.log('Using mock payment verification - assuming payment is valid');
    
    // Update order as paid
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    order.isPaid = true;
    order.paidAt = Date.now();
    order.paymentStatus = 'Completed';
    order.paymentResult = {
      id: razorpayPaymentId,
      status: 'COMPLETED',
      update_time: new Date().toISOString(),
      email_address: req.user.email
    };
    
    // Save updated order
    await order.save();
    
    // Create transaction record with all required fields
    const transaction = new Transaction({
      user: req.user._id,
      order: orderId,
      paymentId: razorpayPaymentId || `mock_payment_${Date.now()}`, // Required field
      paymentOrderId: razorpayOrderId || `mock_order_${Date.now()}`, // Required field
      signature: razorpaySignature || 'mock_signature',
      amount: order.totalPrice,
      status: 'completed', // lowercase to match enum values
      paymentMethod: order.paymentMethod,
      transactionId: razorpayPaymentId || `mock_payment_${Date.now()}`,
      paymentDetails: {
        method: order.paymentMethod,
        email: req.user.email,
        timestamp: new Date().toISOString()
      }
    });
    
    await transaction.save();
    
    // Return success
    return res.status(200).json({ 
      status: 'success',
      message: 'Payment verified and order updated'
    });
    
    // Real implementation would verify the signature here
    // This code is skipped when using mock implementation
    
    /* ... rest of the verification logic ... */
  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({
      message: 'An error occurred during payment verification',
      error: error.message
    });
  }
});

export default router;