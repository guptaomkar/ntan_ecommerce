import express from 'express';
import Wishlist from '../models/wishlistModel.js';
import User from '../models/userModel.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get user's wishlist
// GET /api/wishlist
router.get('/', protect, async (req, res) => {
  try {
    // Safety check for req.user 
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not found or unauthorized' });
    }
    
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');

    if (!wishlist) {
      wishlist = new Wishlist({
        user: req.user._id,
        products: [],
      });
      await wishlist.save();
    }

    res.json(wishlist);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add product to wishlist
// POST /api/wishlist
router.post('/', protect, async (req, res) => {
  try {
    // Safety check for req.user 
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not found or unauthorized' });
    }
    
    const { productId } = req.body;

    let wishlist = await Wishlist.findOne({ user: req.user._id });

    // Create wishlist if it doesn't exist
    if (!wishlist) {
      wishlist = new Wishlist({
        user: req.user._id,
        products: [productId],
      });
    } else {
      // Check if product is already in wishlist
      if (wishlist.products.includes(productId)) {
        return res.status(400).json({ message: 'Product already in wishlist' });
      }

      wishlist.products.push(productId);
    }

    await wishlist.save();
    
    // Return populated wishlist
    const populatedWishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    res.status(201).json(populatedWishlist);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove product from wishlist
// DELETE /api/wishlist/:productId
router.delete('/:productId', protect, async (req, res) => {
  try {
    // Safety check for req.user 
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not found or unauthorized' });
    }
    
    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      return res.status(404).json({ message: 'Wishlist not found' });
    }

    wishlist.products = wishlist.products.filter(
      (product) => product.toString() !== req.params.productId
    );

    await wishlist.save();

    // Return populated wishlist
    const populatedWishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    res.json(populatedWishlist);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Clear wishlist
// DELETE /api/wishlist
router.delete('/', protect, async (req, res) => {
  try {
    // Safety check for req.user 
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not found or unauthorized' });
    }
    
    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      return res.status(404).json({ message: 'Wishlist not found' });
    }

    wishlist.products = [];
    await wishlist.save();

    res.json({ message: 'Wishlist cleared' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;