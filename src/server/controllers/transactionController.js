import Transaction from '../models/transactionModel.js';
import Order from '../models/orderModel.js';
import asyncHandler from 'express-async-handler';

// @desc    Get transactions for a user
// @route   GET /api/transactions
// @access  Private
const getUserTransactions = asyncHandler(async (req, res) => {
  const transactions = await Transaction.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('orderId', 'orderNumber status');
    
  res.json(transactions);
});

// @desc    Create a new transaction
// @route   POST /api/transactions
// @access  Private
const createTransaction = asyncHandler(async (req, res) => {
  const { 
    orderId, 
    amount, 
    status, 
    method, 
    transactionId, 
    platformFee,
    sellerAmount,
    metadata 
  } = req.body;

  // Verify the order exists and belongs to the user
  const order = await Order.findOne({
    _id: orderId,
    user: req.user._id,
  });

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  // Create transaction
  const transaction = new Transaction({
    user: req.user._id,
    orderId,
    amount,
    status,
    method,
    transactionId,
    platformFee: platformFee || (amount * 0.05), // Default 5% platform fee
    sellerAmount: sellerAmount || (amount * 0.95), // Default 95% to seller
    metadata,
  });

  const createdTransaction = await transaction.save();

  // Update order payment status if transaction is complete
  if (status === 'COMPLETED') {
    order.isPaid = true;
    order.paidAt = Date.now();
    order.paymentResult = {
      id: transactionId,
      status: 'COMPLETED',
      update_time: new Date().toISOString(),
    };
    await order.save();
  }

  res.status(201).json(createdTransaction);
});

// @desc    Get transaction by ID
// @route   GET /api/transactions/:id
// @access  Private
const getTransactionById = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).populate('orderId', 'orderNumber status items');

  if (transaction) {
    res.json(transaction);
  } else {
    res.status(404);
    throw new Error('Transaction not found');
  }
});

// @desc    Update transaction status
// @route   PUT /api/transactions/:id/status
// @access  Private/Admin
const updateTransactionStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const transaction = await Transaction.findById(req.params.id);

  if (transaction) {
    transaction.status = status;

    // If status is completed, update the order status
    if (status === 'COMPLETED') {
      const order = await Order.findById(transaction.orderId);
      if (order) {
        order.isPaid = true;
        order.paidAt = Date.now();
        order.paymentResult = {
          id: transaction.transactionId,
          status: 'COMPLETED',
          update_time: new Date().toISOString(),
        };
        await order.save();
      }
    }
    
    // If status is refunded, update the order status
    if (status === 'REFUNDED') {
      const order = await Order.findById(transaction.orderId);
      if (order) {
        order.status = 'Refunded';
        await order.save();
      }
    }

    const updatedTransaction = await transaction.save();
    res.json(updatedTransaction);
  } else {
    res.status(404);
    throw new Error('Transaction not found');
  }
});

// @desc    Get all transactions (admin)
// @route   GET /api/transactions/admin
// @access  Private/Admin
const getAdminTransactions = asyncHandler(async (req, res) => {
  const transactions = await Transaction.find({})
    .sort({ createdAt: -1 })
    .populate('user', 'name email')
    .populate('orderId', 'orderNumber status');
    
  res.json(transactions);
});

// @desc    Get transactions for a specific seller (admin)
// @route   GET /api/transactions/seller/:sellerId
// @access  Private/Admin
const getSellerTransactions = asyncHandler(async (req, res) => {
  // If no sellerId is provided, use the current admin's ID
  const sellerId = req.params.sellerId || req.user._id;
  
  try {
    // Find all orders related to products owned by this seller
    const orders = await Order.find({});
    const orderIds = orders.map(order => order._id);
    
    // Get transactions for these orders
    const transactions = await Transaction.find({
      orderId: { $in: orderIds }
    })
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate('orderId', 'orderNumber status items');
    
    res.json(transactions);
  } catch (error) {
    console.error('Error getting seller transactions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export { 
  getUserTransactions, 
  createTransaction, 
  getTransactionById, 
  updateTransactionStatus,
  getAdminTransactions,
  getSellerTransactions
}; 