import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.js';
import Transaction from '../models/transactionModel.js';
import Order from '../models/orderModel.js';
import User from '../models/userModel.js';
import mongoose from 'mongoose';

const router = express.Router();

// Get all transactions for the logged in user
// GET /api/transactions/my-transactions
router.get('/my-transactions', protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id })
      .populate({
        path: 'order',
        select: 'orderItems status createdAt'
      })
      .sort({ createdAt: -1 });
    
    res.json(transactions);
  } catch (error) {
    console.error('Error fetching user transactions:', error);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
});

// Get transactions for the current admin
// GET /api/transactions/seller-transactions
router.get('/seller-transactions', protect, admin, async (req, res) => {
  try {
    // Get user info to debug
    console.log(`Transaction access for user: ${req.user._id}, isAdmin: ${req.user.isAdmin}, isCompany: ${req.user.isCompany}`);
    
    // The current admin/seller ID
    const sellerId = req.user._id.toString();
    console.log(`Finding transactions for seller/admin ID: ${sellerId}`);
    
    // Get all products created by this seller
    const Product = mongoose.model('Product');
    const sellerProducts = await Product.find({ user: req.user._id }).select('_id user');
    console.log(`Found seller products: ${sellerProducts.length}`);

    if (sellerProducts.length === 0) {
      console.log('No products found for this seller');
      return res.json([]); // Return empty array if seller has no products
    }

    const sellerProductIds = sellerProducts.map(product => product._id);
    
    // Get seller information including platform charge rate
    const sellerInfo = await User.findById(req.user._id).select('platformChargeRate');
    const platformChargeRate = sellerInfo?.platformChargeRate || 0.05; // Default to 5% if not set

    // Find all orders that contain any of the seller's products
    const Order = mongoose.model('Order');
    const orders = await Order.find({
      'orderItems.product': { $in: sellerProductIds }
    }).populate({
      path: 'orderItems.product',
      select: 'name price images user'
    }).populate({
      path: 'user',
      select: 'name email'
    });
    
    console.log(`Found orders with seller products: ${orders.length}`);
    if (orders.length === 0) {
      return res.json([]); // Return empty array if no orders found
    }
    
    const orderIds = orders.map(order => order._id);
    const orderAmountMap = {};
    
    // Fetch all admin users to get their platformChargeRate
    const adminUsers = await User.find({ 
      isAdmin: true, 
      _id: { $in: sellerProductIds.map(product => product.user).filter(Boolean) } 
    }).select('_id name email platformChargeRate');
    
    // Create a map of admin IDs to admin details
    const adminMap = {};
    for (const admin of adminUsers) {
      adminMap[admin._id.toString()] = admin;
    }

    for (const order of orders) {
      let adminTotal = 0;
      let orderTotal = 0;
      let adminItems = [];
      let adminId = null;
      let adminDetails = null;
      
      // Calculate the portion of the order total that belongs to this admin
      for (const item of order.orderItems) {
        // Support both quantity and qty fields
        const quantity = item.quantity || item.qty || 1;
        const itemTotal = item.price * quantity;
        orderTotal += itemTotal;
        
        // Check if this item's product belongs to the current admin
        const productId = item.product?._id || item.product;
        const productUserId = item.product?.user;
        
        if (productId) {
          const isAdminProduct = productUserId 
            ? productUserId.toString() === req.user._id.toString()
            : sellerProductIds.some(id => id.toString() === productId.toString());
            
          if (isAdminProduct) {
            adminTotal += itemTotal;
            adminItems.push(item);
            
            // Store the admin ID if available
            if (productUserId) {
              adminId = productUserId.toString();
              adminDetails = adminMap[adminId] || {
                platformChargeRate: platformChargeRate // Use the seller's platform charge rate
              };
            } else {
              // Use the current seller's info if product user is not available
              adminId = req.user._id.toString();
              adminDetails = {
                platformChargeRate: platformChargeRate
              };
            }
          }
        }
      }
      
      // Store the ratio of admin's products to total order and the admin items
      orderAmountMap[order._id.toString()] = {
        ratio: orderTotal > 0 ? adminTotal / orderTotal : 0,
        adminAmount: adminTotal,
        adminItems: adminItems,
        user: order.user,
        adminId: adminId,
        adminDetails: adminDetails
      };
    }
    
    // Get transactions for these orders
    const Transaction = mongoose.model('Transaction');
    
    // First check if any transactions exist in the system
    const totalTransCount = await Transaction.countDocuments({});
    console.log('Total transactions in system:', totalTransCount);
    
    const transactions = await Transaction.find({
      order: { $in: orderIds }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate({
        path: 'order',
        select: 'orderItems status createdAt totalPrice paymentMethod',
        populate: {
          path: 'orderItems.product',
          select: 'name price images category user'
        }
      });
    
    console.log(`Found transactions for seller orders: ${transactions.length}`);
    
    // Check which orders have transactions and which don't
    const ordersWithTransactions = new Set(transactions.map(t => t.order?._id?.toString()).filter(Boolean));
    console.log('Orders with existing transactions:', ordersWithTransactions.size);
    
    // For any orders without transactions, create ones automatically
    const ordersWithoutTransactions = orders.filter(order => !ordersWithTransactions.has(order._id.toString()));
    console.log('Orders without transactions:', ordersWithoutTransactions.length);
    
    // Store IDs of any new transactions we create
    const newTransactions = [];
    
    for (const order of ordersWithoutTransactions) {
      // Get admin's portion of the order
      const orderData = orderAmountMap[order._id.toString()];
      const adminAmount = orderData.adminAmount;
      
      if (adminAmount > 0) {
        try {
          // Determine transaction status based on order status
          let transactionStatus = 'pending';
          if (order.status) {
            const status = order.status.toLowerCase();
            if (status === 'delivered') {
              transactionStatus = 'completed';
            } else if (status === 'cancelled') {
              transactionStatus = 'failed';
            } else if (status === 'refunded') {
              transactionStatus = 'refunded';
            }
          }
          
          // Create a new transaction record
          const newTransaction = new Transaction({
            user: order.user || req.user._id,
            order: order._id,
            paymentId: `auto-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            paymentOrderId: order._id.toString(),
            signature: 'auto-generated',
            amount: adminAmount,
            currency: 'INR',
            status: transactionStatus,
            paymentMethod: order.paymentMethod || 'Razorpay',
            transactionId: `txn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            method: {
              type: 'card',
              details: { cardType: 'Unknown', last4: '****' }
            }
          });
          
          // If admin details are available, set platform fee information
          if (orderData.adminDetails && typeof orderData.adminDetails.platformChargeRate === 'number') {
            const platformChargeRate = orderData.adminDetails.platformChargeRate;
            newTransaction.platformFeeRate = platformChargeRate;
            newTransaction.platformFee = adminAmount * platformChargeRate;
            newTransaction.sellerAmount = adminAmount * (1 - platformChargeRate);
          } else {
            // Default to 5% if not specified
            newTransaction.platformFeeRate = 0.05;
            newTransaction.platformFee = adminAmount * 0.05;
            newTransaction.sellerAmount = adminAmount * 0.95;
          }
          
          const savedTransaction = await newTransaction.save();
          console.log('Created transaction record for order:', order._id);
          newTransactions.push(savedTransaction._id);
        } catch (err) {
          console.error('Error creating transaction for order:', order._id, err);
        }
      }
    }
    
    // If we created new transactions, we need to fetch them all again
    let allTransactions = transactions;
    if (newTransactions.length > 0) {
      allTransactions = await Transaction.find({
        $or: [
          { order: { $in: orderIds } },
          { _id: { $in: newTransactions } }
        ]
      })
        .sort({ createdAt: -1 })
        .populate('user', 'name email')
        .populate({
          path: 'order',
          select: 'orderItems status createdAt totalPrice paymentMethod',
          populate: {
            path: 'orderItems.product',
            select: 'name price images category user'
          }
        });
    }
    
    // Adjust transaction amounts to reflect only the admin's portion
    const adjustedTransactions = allTransactions.map(transaction => {
      const transObj = transaction.toObject();
      const orderId = transaction.order?._id?.toString();
      
      if (orderId && orderAmountMap[orderId]) {
        // Adjust the amount to reflect only this admin's portion
        const adminAmount = orderAmountMap[orderId].adminAmount;
        
        // Get the admin's specific platform charge rate, defaulting to 5% if not set
        const User = mongoose.model('User');
        let platformFeeRate = 0.05; // Default 5% platform fee
        
        // Find and use the admin-specific platform charge rate if available
        if (orderAmountMap[orderId].adminId) {
          const adminId = orderAmountMap[orderId].adminId;
          const admin = orderAmountMap[orderId].adminDetails;
          
          if (admin && admin.platformChargeRate !== undefined) {
            platformFeeRate = admin.platformChargeRate;
          }
        }
        
        transObj.amount = adminAmount;
        transObj.platformFeeRate = platformFeeRate;
        transObj.platformFee = adminAmount * platformFeeRate;
        transObj.sellerAmount = adminAmount * (1 - platformFeeRate);
        
        // Add reference to the admin items for this order
        transObj.adminItems = orderAmountMap[orderId].adminItems;
      }
      
      return transObj;
    });
    
    console.log(`Returning filtered transactions: ${adjustedTransactions.length}`);
    res.json(adjustedTransactions);
  } catch (error) {
    console.error('Error getting seller transactions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get transactions for a specific seller (admin)
// GET /api/transactions/seller/:sellerId
router.get('/seller/:sellerId', protect, admin, async (req, res) => {
  try {
    // Get user info to debug
    console.log(`Transaction access for user: ${req.user._id}, isAdmin: ${req.user.isAdmin}, isCompany: ${req.user.isCompany}`);
    
    // Only the company owner (isAdmin=true AND isCompany=true) can view other sellers' transactions
    const isCompanyOwner = req.user.isAdmin && req.user.isCompany;
    
    const sellerId = req.params.sellerId;
    
    // If viewing another seller's transactions, verify current user is a company owner
    if (sellerId !== req.user._id.toString() && !isCompanyOwner) {
      return res.status(403).json({ 
        message: 'Access denied: Only company owners can view other sellers\' transactions'
      });
    }
    
    console.log(`Finding transactions for seller/admin ID: ${sellerId}`);
    
    // Get all products created by this seller
    const Product = mongoose.model('Product');
    const sellerProducts = await Product.find({ user: sellerId }).select('_id user');
    console.log(`Found seller products: ${sellerProducts.length}`);
    
    if (sellerProducts.length === 0) {
      console.log('No products found for this seller');
      return res.json([]); // Return empty array if seller has no products
    }
    
    const sellerProductIds = sellerProducts.map(product => product._id);
    
    // Get seller information including platform charge rate
    const sellerInfo = await User.findById(sellerId).select('platformChargeRate');
    const platformChargeRate = sellerInfo?.platformChargeRate || 0.05; // Default to 5% if not set

    // Find all orders that contain any of the seller's products
    const Order = mongoose.model('Order');
    const orders = await Order.find({
      'orderItems.product': { $in: sellerProductIds }
    }).populate({
      path: 'orderItems.product',
      select: 'name price images user'
    }).populate({
      path: 'user',
      select: 'name email'
    });
    
    console.log(`Found orders with seller products: ${orders.length}`);
    if (orders.length === 0) {
      return res.json([]); // Return empty array if no orders found
    }
    
    const orderIds = orders.map(order => order._id);
    const orderAmountMap = {};
    
    // Fetch all admin users to get their platformChargeRate
    const adminUsers = await User.find({ 
      isAdmin: true, 
      _id: sellerId
    }).select('_id name email platformChargeRate');
    
    // Create a map of admin IDs to admin details
    const adminMap = {};
    for (const admin of adminUsers) {
      adminMap[admin._id.toString()] = admin;
    }

    for (const order of orders) {
      let adminTotal = 0;
      let orderTotal = 0;
      let adminItems = [];
      
      // Calculate the portion of the order total that belongs to this admin
      for (const item of order.orderItems) {
        // Support both quantity and qty fields
        const quantity = item.quantity || item.qty || 1;
        const itemTotal = item.price * quantity;
        orderTotal += itemTotal;
        
        // Check if this item's product belongs to the current admin
        const productId = item.product?._id || item.product;
        const productUserId = item.product?.user;
        
        if (productId) {
          const isAdminProduct = productUserId 
            ? productUserId.toString() === sellerId.toString()
            : sellerProductIds.some(id => id.toString() === productId.toString());
            
          if (isAdminProduct) {
            adminTotal += itemTotal;
            adminItems.push(item);
          }
        }
      }
      
      // Store the ratio of admin's products to total order and the admin items
      orderAmountMap[order._id.toString()] = {
        ratio: orderTotal > 0 ? adminTotal / orderTotal : 0,
        adminAmount: adminTotal,
        adminItems: adminItems,
        user: order.user,
        adminId: sellerId,
        adminDetails: adminMap[sellerId] || {
          platformChargeRate: platformChargeRate // Use the seller's platform charge rate
        }
      };
    }
    
    // Get transactions for these orders
    const transactions = await Transaction.find({
      order: { $in: orderIds }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate({
        path: 'order',
        select: 'orderItems status createdAt',
        populate: {
          path: 'orderItems.product',
          select: 'name price images category'
        }
      });
    
    console.log(`Found transactions for seller orders: ${transactions.length}`);
    
    // Adjust transaction amounts to reflect only the admin's portion
    const adjustedTransactions = transactions.map(transaction => {
      const transObj = transaction.toObject();
      const orderId = transaction.order?._id?.toString();
      
      if (orderId && orderAmountMap[orderId]) {
        // Adjust the amount to reflect only this admin's portion
        const adminAmount = orderAmountMap[orderId].adminAmount;
        
        // Get admin's custom platform fee rate
        const User = mongoose.model('User');
        let platformFeeRate = 0.05; // Default 5% platform fee
        
        // Try to get the admin's specific platform charge rate
        const admin = orderAmountMap[orderId].adminDetails;
        if (admin && admin.platformChargeRate !== undefined) {
          platformFeeRate = admin.platformChargeRate;
        }
        
        transObj.amount = adminAmount;
        transObj.platformFeeRate = platformFeeRate;
        transObj.platformFee = adminAmount * platformFeeRate;
        transObj.sellerAmount = adminAmount * (1 - platformFeeRate);
        
        // Add reference to the admin items for this order
        transObj.adminItems = orderAmountMap[orderId].adminItems;
      }
      
      return transObj;
    });
    
    console.log(`Returning filtered transactions: ${adjustedTransactions.length}`);
    res.json(adjustedTransactions);
  } catch (error) {
    console.error('Error getting seller transactions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get total revenue from all admins
// GET /api/transactions/total-revenue
router.get('/total-revenue', protect, admin, async (req, res) => {
  try {
    // Verify user is a company owner (isAdmin=true AND isCompany=true)
    const isCompanyOwner = req.user.isAdmin && req.user.isCompany;
    
    if (!isCompanyOwner) {
      return res.status(403).json({ 
        message: 'Access denied: Only company owners can view total revenue data'
      });
    }
    
    // Get all transactions
    const Transaction = mongoose.model('Transaction');
    const transactions = await Transaction.find({})
      .populate('order', 'totalPrice');
    
    let totalRevenue = 0;
    
    // Sum up all transaction amounts
    transactions.forEach(transaction => {
      let amount = 0;
      
      // Try to get amount from different sources
      if (typeof transaction.amount === 'number' && !isNaN(transaction.amount)) {
        amount = transaction.amount;
      } else if (typeof transaction.amount === 'string') {
        amount = parseFloat(transaction.amount) || 0;
      } else if (transaction.order && typeof transaction.order.totalPrice === 'number') {
        amount = transaction.order.totalPrice;
      }
      
      totalRevenue += amount;
    });
    
    res.json({ totalRevenue });
  } catch (error) {
    console.error('Error getting total revenue:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get transaction by ID
// GET /api/transactions/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate({
        path: 'order',
        select: 'orderItems shippingAddress totalPrice status createdAt'
      });
    
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    
    // Check if the transaction belongs to the user or user is admin
    if (transaction.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
      return res.status(401).json({ message: 'Not authorized to view this transaction' });
    }
    
    res.json(transaction);
  } catch (error) {
    console.error('Error fetching transaction:', error);
    res.status(500).json({ message: 'Failed to fetch transaction' });
  }
});

// Get all transactions (admin only)
// GET /api/transactions
router.get('/', protect, admin, async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 10;
    const page = Number(req.query.page) || 1;
    
    const count = await Transaction.countDocuments({});
    const transactions = await Transaction.find({})
      .populate({
        path: 'user',
        select: 'name email'
      })
      .populate({
        path: 'order',
        select: 'orderItems totalPrice status'
      })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });
    
    res.json({
      transactions,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count
    });
  } catch (error) {
    console.error('Error fetching all transactions:', error);
    res.status(500).json({ message: 'Failed to fetch transactions' });
  }
});

// Update transaction status (admin only)
// PUT /api/transactions/:id/status
router.put('/:id/status', protect, admin, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }
    
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    
    // Update transaction status
    transaction.status = status;
    
    // If refunding, also update the order status
    if (status.toUpperCase() === 'REFUNDED' || status.toLowerCase() === 'refunded') {
      if (transaction.order) {
        const order = await Order.findById(transaction.order);
        if (order) {
          order.status = 'Refunded';
          await order.save();
        }
      }
    }
    
    const updatedTransaction = await transaction.save();
    
    res.json(updatedTransaction);
  } catch (error) {
    console.error('Error updating transaction status:', error);
    res.status(500).json({ message: 'Failed to update transaction status' });
  }
});

export default router; 