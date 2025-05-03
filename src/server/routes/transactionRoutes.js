import express from 'express';
import { 
  getUserTransactions, 
  createTransaction, 
  getTransactionById, 
  updateTransactionStatus,
  getAdminTransactions,
  getSellerTransactions
} from '../controllers/transactionController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// User routes
router.route('/')
  .get(protect, getUserTransactions)
  .post(protect, createTransaction);

router.route('/:id')
  .get(protect, getTransactionById);

// Admin routes
router.route('/admin')
  .get(protect, admin, getAdminTransactions);

// Fix the route syntax by splitting into two routes instead of using optional parameter
router.route('/seller')
  .get(protect, admin, getSellerTransactions);

router.route('/seller/:sellerId')
  .get(protect, admin, getSellerTransactions);

router.route('/:id/status')
  .put(protect, admin, updateTransactionStatus);

export default router; 