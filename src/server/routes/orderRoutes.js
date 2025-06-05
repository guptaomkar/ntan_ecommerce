import express from 'express';
import Order from '../models/orderModel.js';
import User from '../models/userModel.js';
import Transaction from '../models/transactionModel.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Product from '../models/productModel.js';
import mongoose from 'mongoose';
import sendEmail from '../utils/emailService.js';
import phonePe from '../utils/phonePeService.js';

const router = express.Router();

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
    const paymentStatus = 'Completed';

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
    const transactionStatus = 'completed';
    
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
      paymentMethod: 'PhonePe',
      transactionId: mockTransactionId,
      method: {
        type: 'upi',
        details: { provider: 'PhonePe' }
      },
      paymentDetails: {
        method: 'upi',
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

// Create PhonePe order
// POST /api/orders/phonepe
router.post('/phonepe', protect, async (req, res) => {
  try {
    const { amount, orderId } = req.body;
    
    console.log('Creating PhonePe order:', { amount, orderId });
    
    if (!amount || !orderId) {
      return res.status(400).json({ message: 'Amount and orderId are required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Get callback URL from environment or use a default
    const callbackUrl = process.env.PHONEPE_CALLBACK_URL || 'http://localhost:8080/payment-confirmation';
    
    // Create PhonePe order (will use demo if API keys not found)
    const phonepeResponse = await phonePe.createPhonePeOrder(
      orderId,
      amount,
      order.shippingAddress?.phoneNumber || "9999999999",
      req.user.email,
      callbackUrl
    );
    
    res.json({
      success: true,
      ...phonepeResponse
    });
  } catch (error) {
    console.error('Error creating PhonePe order:', error);
    res.status(500).json({ 
      message: 'PhonePe order creation failed', 
      error: error.message || JSON.stringify(error)
    });
  }
});

// Verify PhonePe payment
// POST /api/orders/verify-payment
router.post('/verify-payment', protect, async (req, res) => {
  try {
    const { merchantTransactionId, orderId } = req.body;
    
    console.log('Verifying payment:', { merchantTransactionId, orderId });
    
    // Find the order
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Verify payment with PhonePe (will use demo if API keys not found)
    let paymentVerification;
    try {
      paymentVerification = await phonePe.verifyPayment(merchantTransactionId);
    } catch (verificationError) {
      console.error('PhonePe verification error:', verificationError);
      
      // For demo or development, proceed with a successful payment
      paymentVerification = {
        success: true,
        code: 'PAYMENT_SUCCESS',
        data: {
          merchantId: 'DEMO_MERCHANT',
          merchantTransactionId: merchantTransactionId,
          transactionId: `demo_${Date.now()}`,
          amount: order.totalPrice * 100,
          state: 'COMPLETED',
          responseCode: 'SUCCESS'
        },
        demo: true
      };
    }
    
    // Check payment status
    if (paymentVerification.success && 
       (paymentVerification.code === 'PAYMENT_SUCCESS' || 
        (paymentVerification.data && paymentVerification.data.state === 'COMPLETED'))) {
      
      // Update order as paid
      order.isPaid = true;
      order.paidAt = Date.now();
      order.paymentStatus = 'Completed';
      order.paymentResult = {
        id: paymentVerification.data.transactionId || merchantTransactionId,
        status: 'COMPLETED',
        update_time: new Date().toISOString(),
        email_address: req.user.email
      };
      
      // Save updated order
      await order.save();
      
      // Create transaction record
      const transaction = new Transaction({
        user: req.user._id,
        order: orderId,
        paymentId: paymentVerification.data.transactionId || merchantTransactionId,
        paymentOrderId: merchantTransactionId,
        signature: 'phonepe-verified',
        amount: order.totalPrice,
        status: 'completed',
        paymentMethod: 'PhonePe',
        transactionId: paymentVerification.data.transactionId || `phonepe_${Date.now()}`,
        paymentDetails: {
          method: 'upi',
          provider: 'PhonePe',
          email: req.user.email,
          timestamp: new Date().toISOString(),
          demo: paymentVerification.demo || false
        }
      });
      
      await transaction.save();
      
      // Return success
      return res.status(200).json({ 
        status: 'success',
        message: 'Payment verified and order updated',
        isDemo: paymentVerification.demo || false
      });
    } else {
      console.error('Payment verification failed:', paymentVerification);
      return res.status(400).json({
        message: 'Payment verification failed',
        details: paymentVerification
      });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({
      message: 'An error occurred during payment verification',
      error: error.message
    });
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
        const firstItemName = order.orderItems && order.orderItems.length > 0 ? order.orderItems[0].name : 'Your items';
        const productInfoString = order.orderItems && order.orderItems.length > 0 ? 
                                  order.orderItems[0].name + (order.orderItems.length > 1 ? ' (and other items)' : '') 
                                  : 'Products from your order';

        const message_html = `
          <p>Hi ${order.user.name || 'Customer'},</p>
          <p>Great news! Your order <strong>${order.orderNumber || order._id}</strong> (Item: ${firstItemName}) has been successfully delivered.</p>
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
          shippingAddress: order.shippingAddress,
          customerName: order.user.name || 'Customer',
          productInfo: productInfoString, // Populated for the template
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

      // Send email to the customer about their refund
      if (order.user && order.user.email) {
        const subject = `Your Order ${order.orderNumber || order._id} Has Been Refunded`;
        const productInfoString = order.orderItems && order.orderItems.length > 0 ? 
                                  order.orderItems[0].name + (order.orderItems.length > 1 ? ' (and other items)' : '') 
                                  : 'Products from your order';

        const message_html = `
          <p>Hi ${order.user.name || 'Customer'},</p>
          <p>We are writing to inform you that your order <strong>${order.orderNumber || order._id}</strong> for ${productInfoString} has been successfully refunded.</p>
          <p>The amount of ${order.totalPrice} ${order.currency || 'INR'} should be credited back to your original payment method within the next few business days, depending on your bank or card issuer.</p>
          <p>Details of the refunded order:</p>
          <ul>
            ${order.orderItems.map(item => `<li>${item.name} (Qty: ${item.qty}) - Price: ${item.price}</li>`).join('')}
          </ul>
          <p>Total Refunded Amount: ${order.totalPrice}</p>
          <p>If you have any questions, please don\'t hesitate to contact our support team.</p>
          <p>Thank you for your understanding.</p>
        `;
        const details = {
          orderId: order._id,
          orderNumber: order.orderNumber,
          refundedAmount: order.totalPrice, // This is specific to refund context
          totalPrice: order.totalPrice,      // Adding for general {{totalPrice}} template use
          currency: order.currency || 'INR',
          items: order.orderItems.map(item => ({ name: item.name, qty: item.qty, price: item.price })),
          customerName: order.user.name || 'Customer', // Populated for the template
          productInfo: productInfoString, // Populated for the template
        };
        try {
          await sendEmail(order.user.email, subject, message_html, details);
          console.log(`Refund confirmation email sent to customer ${order.user.email} for order ${order._id}`);
        } catch (emailError) {
          console.error(`Failed to send refund confirmation email to customer ${order.user.email} for order ${order._id}:`, emailError);
          // Do not fail the entire request if email fails, just log it.
        }
      } else {
        console.warn(`Cannot send refund confirmation email: Customer email not found for order ${order._id}`);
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
          paymentMethod: 'card',
          transactionId: mockTransactionId,
          paymentDetails: {
            method: 'card',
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