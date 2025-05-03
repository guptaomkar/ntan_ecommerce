import Review from '../models/reviewModel.js';
import Product from '../models/productModel.js';
import asyncHandler from 'express-async-handler';

// @desc    Get reviews by user
// @route   GET /api/reviews/user
// @access  Private
const getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('product', 'name price images')
    .populate('user', 'name');
  
  res.json(reviews);
});

// @desc    Get reviews by product
// @route   GET /api/reviews/product/:productId
// @access  Public
const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId })
    .sort({ createdAt: -1 })
    .populate('user', 'name');
  
  res.json(reviews);
});

// @desc    Create a review
// @route   POST /api/reviews
// @access  Private
const createReview = asyncHandler(async (req, res) => {
  const { productId, orderId, rating, title, content, images } = req.body;

  // Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // Check if user has already reviewed this product
  const existingReview = await Review.findOne({
    user: req.user._id,
    product: productId
  });

  if (existingReview) {
    res.status(400);
    throw new Error('Product already reviewed');
  }

  const review = new Review({
    user: req.user._id,
    product: productId,
    order: orderId || null,
    rating,
    title,
    content,
    images: images || []
  });

  const createdReview = await review.save();

  // Update product ratings
  const allProductReviews = await Review.find({ product: productId });
  const totalRatings = allProductReviews.reduce((acc, item) => acc + item.rating, 0);
  const averageRating = totalRatings / allProductReviews.length;

  product.rating = averageRating;
  product.numReviews = allProductReviews.length;
  await product.save();

  res.status(201).json(createdReview);
});

// @desc    Update a review
// @route   PUT /api/reviews/:id
// @access  Private
const updateReview = asyncHandler(async (req, res) => {
  const { rating, title, content, images } = req.body;

  const review = await Review.findOne({
    _id: req.params.id,
    user: req.user._id
  });

  if (review) {
    review.rating = rating || review.rating;
    review.title = title || review.title;
    review.content = content || review.content;
    review.images = images || review.images;

    const updatedReview = await review.save();

    // Update product ratings
    const product = await Product.findById(review.product);
    if (product) {
      const allProductReviews = await Review.find({ product: review.product });
      const totalRatings = allProductReviews.reduce((acc, item) => acc + item.rating, 0);
      const averageRating = totalRatings / allProductReviews.length;

      product.rating = averageRating;
      await product.save();
    }

    res.json(updatedReview);
  } else {
    res.status(404);
    throw new Error('Review not found');
  }
});

// @desc    Delete a review
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({
    _id: req.params.id,
    user: req.user._id
  });

  if (review) {
    const productId = review.product;
    await review.remove();

    // Update product ratings
    const product = await Product.findById(productId);
    if (product) {
      const allProductReviews = await Review.find({ product: productId });
      
      if (allProductReviews.length > 0) {
        const totalRatings = allProductReviews.reduce((acc, item) => acc + item.rating, 0);
        const averageRating = totalRatings / allProductReviews.length;
        product.rating = averageRating;
      } else {
        product.rating = 0;
      }
      
      product.numReviews = allProductReviews.length;
      await product.save();
    }

    res.json({ message: 'Review removed' });
  } else {
    res.status(404);
    throw new Error('Review not found');
  }
});

// @desc    Mark review as helpful
// @route   PUT /api/reviews/:id/helpful
// @access  Private
const markReviewAsHelpful = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (review) {
    review.helpful = review.helpful + 1;
    const updatedReview = await review.save();
    res.json(updatedReview);
  } else {
    res.status(404);
    throw new Error('Review not found');
  }
});

export { 
  getUserReviews, 
  getProductReviews, 
  createReview, 
  updateReview, 
  deleteReview, 
  markReviewAsHelpful 
}; 