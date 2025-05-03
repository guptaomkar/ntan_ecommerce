import express from 'express';
import { 
  getUserTransactions, 
  createTransaction, 
  getTransactionById, 
  updateTransactionStatus,
  getAdminTransactions 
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

router.route('/:id/status')
  .put(protect, admin, updateTransactionStatus);

export default router; 