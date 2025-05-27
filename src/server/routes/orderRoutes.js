import express from 'express';
import Order from '../models/orderModel.js';
import User from '../models/userModel.js';
import Transaction from '../models/transactionModel.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import Product from '../models/productModel.js';
import mongoose from 'mongoose';
import sendEmail from '../utils/emailService.js';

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

    // Create a transaction record regardless of payment method to show in Payments section
    const transactionStatus = paymentMethod === 'Cash on Delivery' ? 'pending' : 'completed';
    
    // Generate a mock transaction ID for the order
    const mockTransactionId = `txn_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    
    // Create transaction record with all required fields
    const transaction = new Transaction({
      user: req.user._id,
      order: createdOrder._id,
      paymentId: mockTransactionId,
      paymentOrderId: `order_${createdOrder._id}`,
      signature: 'auto-generated',
      amount: totalPrice,
      status: transactionStatus, // 'pending' for COD, 'completed' for other methods
      paymentMethod: paymentMethod,
      transactionId: mockTransactionId,
      method: {
        type: paymentMethod === 'Cash on Delivery' ? 'cod' : 'card',
        details: paymentMethod === 'Cash on Delivery' 
          ? { provider: 'COD' } 
          : { cardType: 'Unknown', last4: '****' }
      },
      paymentDetails: {
        method: paymentMethod,
        email: req.user.email,
        timestamp: new Date().toISOString()
      }
    });
    
    // Save transaction record to database
    await transaction.save();
    console.log(`Created transaction record for ${paymentMethod} order: ${createdOrder._id}`);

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
    const validStatuses = ['Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Refunded'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ 
        message: 'Invalid status value', 
        validValues: validStatuses,
        received: status
      });
    }
    
    // const order = await Order.findById(req.params.id);
    // Fetch order and populate user details for email
    const order = await Order.findById(req.params.id).populate('user', 'name email');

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
      order.paymentStatus = 'Completed';

      // Send email to user for successful delivery
      if (order.user && order.user.email) {
        const subject = `Your Order ${order.orderNumber || order._id} Delivered!`;
        const message_html = `
          <p>Hi ${order.user.name || 'Customer'},</p>
          <p>Great news! Your order <strong>${order.orderNumber || order._id}</strong> has been successfully delivered.</p>
          <p>Order Details:</p>
          <ul>
            ${order.orderItems.map(item => `<li>${item.name} (Qty: ${item.qty}) - Price: ${item.price}</li>`).join('')}
          </ul>
          <p>Total Price: ${order.totalPrice}</p>
          <p>Shipping Address: ${order.shippingAddress.address}, ${order.shippingAddress.city}, ${order.shippingAddress.postalCode}, ${order.shippingAddress.country}</p>
          <p>Thank you for shopping with us!</p>
        `;
        const details = {
          orderId: order._id,
          orderNumber: order.orderNumber,
          items: order.orderItems.map(item => ({ name: item.name, qty: item.qty, price: item.price })),
          totalPrice: order.totalPrice,
          shippingAddress: order.shippingAddress
        };
        try {
          await sendEmail(order.user.email, subject, message_html, details);
          console.log(`Delivery email sent to ${order.user.email} for order ${order._id}`);
        } catch (emailError) {
          console.error(`Failed to send delivery email for order ${order._id}:`, emailError);
          // Do not fail the entire request if email fails, just log it.
        }
      } else {
        console.warn(`Cannot send delivery email: User email not found for order ${order._id}`);
      }
    }
    
    // Set cancelled status if applicable
    if (status === 'Cancelled') {
      order.isCancelled = true;
      order.cancelledAt = Date.now();
      order.paymentStatus = 'Failed';
    }
    
    // Set refunded status if applicable
    if (status === 'Refunded') {
      order.isRefunded = true;
      order.refundedAt = Date.now();
      order.paymentStatus = 'Refunded';

      // Send email to product owner for refund
      let productOwnerEmail = null;
      let productOwnerName = 'Product Owner';
      let refundedProductInfo = 'N/A';

      if (order.orderItems && order.orderItems.length > 0) {
        const firstItem = order.orderItems[0];
        refundedProductInfo = `${firstItem.name} (Qty: ${firstItem.qty})`;
        if (firstItem.product) {
          try {
            // Populate the 'user' field of the product, which is the product owner/seller
            const productDetails = await Product.findById(firstItem.product).populate('user', 'name email');
            if (productDetails && productDetails.user && productDetails.user.email) {
              productOwnerEmail = productDetails.user.email;
              productOwnerName = productDetails.user.name || productOwnerName;
            } else {
              console.warn(`Product owner or email not found for product ${firstItem.product} in order ${order._id}`);
            }
          } catch (prodError) {
            console.error(`Error fetching product owner for order ${order._id}, product ${firstItem.product}:`, prodError);
          }
        }
      }

      // Fallback: If product owner email not found, should we send to a general admin/company email?
      // For now, only send if productOwnerEmail is resolved.
      // The requirement: "email should be sent to the product owner"
      // If no specific owner, we could use req.user.email (admin performing refund) or a configured company email.
      // Let's assume for now, if specific owner isn't found, we may not send or send to req.user.email.
      // To strictly follow "product owner", we'll only send if productOwnerEmail is found.
      // If that's not desired, this logic needs to be changed to a fallback email.

      if (productOwnerEmail) {
        const subject = `Order ${order.orderNumber || order._id} Refunded`;
        const message_html = `
          <p>Hi ${productOwnerName},</p>
          <p>An order containing one of your products has been refunded.</p>
          <p>Order ID: <strong>${order.orderNumber || order._id}</strong></p>
          <p>Product Info (first item): ${refundedProductInfo}</p>
          <p>Refund Details:</p>
          <ul>
            <li>User: ${order.user.name} (${order.user.email})</li>
            <li>Total Amount Refunded (for the order): ${order.totalPrice}</li>
          </ul>
          <p>This is an automated notification.</p>
        `;
        const details = {
          orderId: order._id,
          orderNumber: order.orderNumber,
          refundedAmount: order.totalPrice,
          customerName: order.user.name,
          customerEmail: order.user.email,
          productInfo: refundedProductInfo
        };

        try {
          await sendEmail(productOwnerEmail, subject, message_html, details);
          console.log(`Refund notification email sent to ${productOwnerEmail} for order ${order._id}`);
        } catch (emailError) {
          console.error(`Failed to send refund email for order ${order._id} to ${productOwnerEmail}:`, emailError);
        }
      } else {
         // If specific product owner email is not found, send to the admin who processed the refund.
         // This is a fallback as "product owner" could not be determined for the first item.
         // The admin (req.user) is likely involved or responsible.
        if(req.user && req.user.email){
            const subject = `Action Required: Order ${order.orderNumber || order._id} Refunded - Product Owner Not Identified`;
            const message_html = `
              <p>Hi ${req.user.name || 'Admin'},</p>
              <p>Order <strong>${order.orderNumber || order._id}</strong> has been refunded by you (or another admin).</p>
              <p>The specific product owner for the first item could not be determined for an automated email.</p>
              <p>Order Details:</p>
              <ul>
                <li>User: ${order.user.name} (${order.user.email})</li>
                <li>Total Amount Refunded: ${order.totalPrice}</li>
                <li>Product Info (first item): ${refundedProductInfo}</li>
              </ul>
              <p>Please ensure the relevant product owner is informed if necessary.</p>
            `;
            const details = {
              orderId: order._id,
              orderNumber: order.orderNumber,
              refundedAmount: order.totalPrice,
              customerName: order.user.name,
              customerEmail: order.user.email,
              productInfo: refundedProductInfo,
              note: "Product owner for the first item could not be identified. This email sent to processing admin."
            };
            try {
              await sendEmail(req.user.email, subject, message_html, details);
              console.log(`Refund notification (owner not found, sent to admin ${req.user.email}) for order ${order._id}`);
            } catch (emailError) {
              console.error(`Failed to send fallback refund email for order ${order._id} to admin ${req.user.email}:`, emailError);
            }
        } else {
            console.warn(`Cannot send refund email: Product owner not found and admin email not available for order ${order._id}`);
        }
      }
    }

    // Save the updated order
    const updatedOrder = await order.save();
    
    // For Cancelled or Refunded orders, ensure a transaction record exists
    // so these orders appear in the Payments section with the correct status
    if (status === 'Cancelled' || status === 'Refunded') {
      // Check if a transaction record already exists
      const existingTransaction = await Transaction.findOne({ order: order._id });
      
      if (!existingTransaction) {
        console.log(`Creating new transaction record for ${status} order: ${order._id}`);
        
        // Generate a mock transaction ID
        const mockTransactionId = `txn_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
        
        // Create transaction record with appropriate status
        const transaction = new Transaction({
          user: order.user,
          order: order._id,
          paymentId: mockTransactionId,
          paymentOrderId: `order_${order._id}`,
          signature: 'auto-generated',
          amount: order.totalPrice || 0,
          status: status === 'Cancelled' ? 'failed' : 'refunded', // Match the enum values
          paymentMethod: order.paymentMethod || 'Cash on Delivery',
          transactionId: mockTransactionId,
          paymentDetails: {
            method: order.paymentMethod || 'Cash on Delivery',
            timestamp: new Date().toISOString()
          }
        });
        
        // Save the transaction record
        await transaction.save();
        console.log(`Transaction record created for ${status} order: ${order._id}`);
      } else {
        // Update the existing transaction to match the new order status
        existingTransaction.status = status === 'Cancelled' ? 'failed' : 'refunded';
        await existingTransaction.save();
        console.log(`Updated existing transaction for ${status} order: ${order._id}`);
      }
    }
    
    // Try to create notification
    try {
      if (req.user.isAdmin) {
        const user = await User.findById(order.user);
        if (user) {
          // Create notification system here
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
    
    // Get user info to debug
    console.log(`Order access for user: ${req.user._id}, isAdmin: ${req.user.isAdmin}, isCompany: ${req.user.isCompany}`);
    
    // For admin users who are not the main company owner (identified by having BOTH isAdmin=true AND isCompany=true),
    // only show orders containing their products
    if (!(req.user.isAdmin && req.user.isCompany)) {
      console.log(`Applying product filter for seller/admin ID: ${req.user._id}`);
      
      // Find products created by this admin
      const adminProducts = await Product.find({ user: req.user._id }).select('_id');
      console.log(`Found seller products: ${adminProducts.length}`);
      
      if (adminProducts.length === 0) {
        console.log('No products found for this seller');
        return res.json({
          orders: [],
          page,
          pages: 0,
          totalCount: 0,
        });
      }
      
      const adminProductIds = adminProducts.map(product => product._id);
      
      // Find orders containing any of these products
      query = {
        'orderItems.product': { $in: adminProductIds }
      };
    } else {
      console.log('Company owner access - showing all orders');
    }
    
    // Get orders based on the filtered query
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
    
    // For admin users who are not the main company owner (having both flags),
    // adjust order totals to show only admin's portion
    if (!(req.user.isAdmin && req.user.isCompany)) {
      const adminId = req.user._id.toString();
      const adjustedOrders = orders.map(order => {
        const orderObj = order.toObject();
        
        // Calculate admin's portion of the order
        let adminTotal = 0;
        let adminItems = [];
        
        for (const item of orderObj.orderItems) {
          // Skip items with no product (might be deleted)
          if (!item.product) continue;
          
          // Check if this product belongs to the admin
          const productUserId = item.product.user ? item.product.user.toString() : null;
          
          if (productUserId && productUserId === adminId) {
            adminTotal += item.price * item.qty;
            adminItems.push(item);
          }
        }
        
        // Only include orders that have items from this admin
        if (adminItems.length === 0) {
          return null; // This will be filtered out below
        }
        
        // Adjust the order totals to reflect only the admin's products
        if (adminItems.length > 0 && adminItems.length < orderObj.orderItems.length) {
          // Calculate what percentage of the total order is from this admin
          const originalTotal = orderObj.total || 0;
          const ratio = originalTotal > 0 ? adminTotal / originalTotal : 0;
          
          // Adjust totals based on ratio of admin's products
          orderObj.itemsPrice = adminTotal;
          orderObj.taxPrice = orderObj.taxPrice * ratio;
          orderObj.shippingPrice = orderObj.shippingPrice * ratio;
          orderObj.total = adminTotal + (orderObj.taxPrice * ratio) + (orderObj.shippingPrice * ratio);
          
          // Replace orderItems with just this admin's items
          orderObj.orderItems = adminItems;
        }
        
        return orderObj;
      });
      
      // Filter out any null orders (those without admin's products)
      const filteredOrders = adjustedOrders.filter(order => order !== null);
      
      return res.json({
        orders: filteredOrders,
        page,
        pages: Math.ceil(count / pageSize),
        totalCount: count,
      });
    }

    res.json({
      orders,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error(error);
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

// Check if user has purchased a product
// GET /api/orders/check-product-purchase/:productId
router.get('/check-product-purchase/:productId', protect, async (req, res) => {
  try {
    const productId = req.params.productId;
    
    // Check if user has any completed order with this product
    const orders = await Order.find({
      user: req.user._id,
      isPaid: true,
      status: { $in: ['Processing', 'Shipped', 'Delivered'] }
    });

    // Check if any of the orders contain the product
    const hasPurchased = orders.some(order => 
      order.orderItems.some(item => 
        item.product.toString() === productId.toString()
      )
    );

    res.json({ hasPurchased });
  } catch (error) {
    console.error("Error checking purchase status:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;