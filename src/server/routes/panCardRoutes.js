import express from 'express';
import { 
  getUserPanCard, 
  createOrUpdatePanCard, 
  verifyPanCard 
} from '../controllers/panCardController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// User routes
router.route('/')
  .get(protect, getUserPanCard)
  .post(protect, createOrUpdatePanCard);

// Admin route for verification
router.route('/:id/verify')
  .put(protect, admin, verifyPanCard);

export default router; 