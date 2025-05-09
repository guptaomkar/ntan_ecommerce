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
import Review from '../models/reviewModel.js';

const router = express.Router();

// User routes
router.route('/user')
  .get(protect, getUserReviews);

// Product routes
router.route('/product/:productId')
  .get(getProductReviews);

// Check if user has reviewed a product
router.route('/check/:productId')
  .get(protect, async (req, res) => {
    try {
      const review = await Review.findOne({
        user: req.user._id,
        product: req.params.productId
      });
      res.json({ hasReviewed: !!review });
    } catch (error) {
      console.error('Error checking review status:', error);
      res.status(500).json({ message: 'Server error' });
    }
  });

// Review CRUD routes
router.route('/')
  .post(protect, createReview);

router.route('/:id')
  .put(protect, updateReview)
  .delete(protect, deleteReview);

router.route('/:id/helpful')
  .put(protect, markReviewAsHelpful);

export default router; 