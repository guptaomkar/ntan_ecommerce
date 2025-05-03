import express from 'express';
import { 
  getUserReviews, 
  getProductReviews, 
  createReview, 
  updateReview, 
  deleteReview, 
  markReviewAsHelpful 
} from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// User routes
router.route('/user')
  .get(protect, getUserReviews);

// Product routes
router.route('/product/:productId')
  .get(getProductReviews);

// Review CRUD routes
router.route('/')
  .post(protect, createReview);

router.route('/:id')
  .put(protect, updateReview)
  .delete(protect, deleteReview);

router.route('/:id/helpful')
  .put(protect, markReviewAsHelpful);

export default router; 