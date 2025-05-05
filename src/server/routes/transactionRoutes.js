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
    // Use the current admin's ID
    const sellerId = req.user._id;
    
    // Find all products owned by this seller/admin
    const Product = mongoose.model('Product');
    const sellerProducts = await Product.find({ user: sellerId }).select('_id');
    const sellerProductIds = sellerProducts.map(product => product._id);
    
    if (sellerProductIds.length === 0) {
      return res.json([]);
    }
    
    // Find all orders containing products owned by this seller
    const Order = mongoose.model('Order');
    let orders = await Order.find({ 
      'orderItems.product': { $in: sellerProductIds } 
    }).select('_id orderItems');
    
    const orderIds = orders.map(order => order._id);
    
    if (orderIds.length === 0) {
      return res.json([]);
    }
    
    // Calculate admin's portion of each order
    const orderAmountMap = {};
    
    for (const order of orders) {
      let adminTotal = 0;
      let orderTotal = 0;
      
      // Calculate the portion of the order total that belongs to this admin
      for (const item of order.orderItems) {
        orderTotal += item.price * item.qty;
        
        // If this item is from the admin's products
        if (sellerProductIds.some(id => id.toString() === item.product.toString())) {
          adminTotal += item.price * item.qty;
        }
      }
      
      // Store the ratio of admin's products to total order
      orderAmountMap[order._id.toString()] = {
        ratio: orderTotal > 0 ? adminTotal / orderTotal : 0,
        adminAmount: adminTotal
      };
    }
    
    // Get transactions for these orders
    const transactions = await Transaction.find({
      orderId: { $in: orderIds }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate({
        path: 'orderId',
        select: 'orderItems status createdAt',
        populate: {
          path: 'orderItems.product',
          select: 'name price images category'
        }
      });
    
    // Adjust transaction amounts to reflect only the admin's portion
    const adjustedTransactions = transactions.map(transaction => {
      const transObj = transaction.toObject();
      const orderId = transaction.orderId?._id?.toString();
      
      if (orderId && orderAmountMap[orderId]) {
        // Adjust the sellerAmount to reflect only this admin's portion
        const ratio = orderAmountMap[orderId].ratio;
        const adminAmount = orderAmountMap[orderId].adminAmount;
        
        // Calculate platform fee based on admin's portion
        const platformFeeRate = 0.05; // 5% platform fee
        
        transObj.amount = adminAmount;
        transObj.platformFee = adminAmount * platformFeeRate;
        transObj.sellerAmount = adminAmount * (1 - platformFeeRate);
      }
      
      return transObj;
    });
    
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
    // If no sellerId is provided, use the current admin's ID
    const sellerId = req.params.sellerId || req.user._id;
    
    // Find all products owned by this seller/admin
    const Product = mongoose.model('Product');
    const sellerProducts = await Product.find({ user: sellerId }).select('_id');
    const sellerProductIds = sellerProducts.map(product => product._id);
    
    if (sellerProductIds.length === 0) {
      return res.json([]);
    }
    
    // Find all orders containing products owned by this seller
    const Order = mongoose.model('Order');
    let orders = await Order.find({ 
      'orderItems.product': { $in: sellerProductIds } 
    }).select('_id orderItems');
    
    const orderIds = orders.map(order => order._id);
    
    if (orderIds.length === 0) {
      return res.json([]);
    }
    
    // Calculate admin's portion of each order
    const orderAmountMap = {};
    
    for (const order of orders) {
      let adminTotal = 0;
      let orderTotal = 0;
      
      // Calculate the portion of the order total that belongs to this admin
      for (const item of order.orderItems) {
        orderTotal += item.price * item.qty;
        
        // If this item is from the admin's products
        if (sellerProductIds.some(id => id.toString() === item.product.toString())) {
          adminTotal += item.price * item.qty;
        }
      }
      
      // Store the ratio of admin's products to total order
      orderAmountMap[order._id.toString()] = {
        ratio: orderTotal > 0 ? adminTotal / orderTotal : 0,
        adminAmount: adminTotal
      };
    }
    
    // Get transactions for these orders
    const transactions = await Transaction.find({
      orderId: { $in: orderIds }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate({
        path: 'orderId',
        select: 'orderItems status createdAt',
        populate: {
          path: 'orderItems.product',
          select: 'name price images category'
        }
      });
    
    // Adjust transaction amounts to reflect only the admin's portion
    const adjustedTransactions = transactions.map(transaction => {
      const transObj = transaction.toObject();
      const orderId = transaction.orderId?._id?.toString();
      
      if (orderId && orderAmountMap[orderId]) {
        // Adjust the sellerAmount to reflect only this admin's portion
        const ratio = orderAmountMap[orderId].ratio;
        const adminAmount = orderAmountMap[orderId].adminAmount;
        
        // Calculate platform fee based on admin's portion
        const platformFeeRate = 0.05; // 5% platform fee
        
        transObj.amount = adminAmount;
        transObj.platformFee = adminAmount * platformFeeRate;
        transObj.sellerAmount = adminAmount * (1 - platformFeeRate);
      }
      
      return transObj;
    });
    
    res.json(adjustedTransactions);
  } catch (error) {
    console.error('Error getting seller transactions:', error);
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

export default router; 