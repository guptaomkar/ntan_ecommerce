import express from 'express';
import Product from '../models/productModel.js';
import { protect, admin, company } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get all products with filtering, sorting, pagination
// GET /api/products
router.get('/', async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 10;
    const page = Number(req.query.page) || 1;
    const keyword = req.query.keyword
      ? {
          name: {
            $regex: req.query.keyword,
            $options: 'i',
          },
        }
      : {};
    const category = req.query.category ? { category: req.query.category } : {};
    const seller = req.query.seller ? { seller: req.query.seller } : {};
    
    const count = await Product.countDocuments({ ...keyword, ...category, ...seller });
    const products = await Product.find({ ...keyword, ...category, ...seller })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a single product by ID
// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (product) {
      res.json(product);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a new product (Admin or Company only)
// POST /api/products
router.post('/', protect, async (req, res) => {
  try {
    // Check if user is admin or company
    if (!req.user.isAdmin && !req.user.isCompany) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const {
      name,
      price,
      description,
      images,
      brand,
      category,
      stock,
      colors,
      sizes,
      variants,
      specifications,
      features,
      isNew,
      isSale,
      salePrice,
      discountPercentage,
      tags,
    } = req.body;

    const product = new Product({
      name,
      price,
      description,
      images: images || [],
      brand,
      category,
      stock: stock || 0,
      rating: 0,
      reviewCount: 0,
      seller: req.user._id,
      colors: colors || [],
      sizes: sizes || [],
      variants: variants || [],
      specifications: specifications || [],
      features: features || [],
      isNew: isNew || false,
      isSale: isSale || false,
      salePrice,
      discountPercentage,
      tags: tags || [],
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update a product (Admin or Product Owner only)
// PUT /api/products/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user is admin or product seller
    if (
      !req.user.isAdmin &&
      (!product.seller || product.seller.toString() !== req.user._id.toString())
    ) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const {
      name,
      price,
      description,
      images,
      brand,
      category,
      stock,
      colors,
      sizes,
      variants,
      specifications,
      features,
      isNew,
      isSale,
      salePrice,
      discountPercentage,
      tags,
    } = req.body;

    product.name = name || product.name;
    product.price = price || product.price;
    product.description = description || product.description;
    product.images = images || product.images;
    product.brand = brand || product.brand;
    product.category = category || product.category;
    product.stock = stock !== undefined ? stock : product.stock;
    product.colors = colors || product.colors;
    product.sizes = sizes || product.sizes;
    product.variants = variants || product.variants;
    product.specifications = specifications || product.specifications;
    product.features = features || product.features;
    product.isNew = isNew !== undefined ? isNew : product.isNew;
    product.isSale = isSale !== undefined ? isSale : product.isSale;
    product.salePrice = salePrice !== undefined ? salePrice : product.salePrice;
    product.discountPercentage = discountPercentage !== undefined ? discountPercentage : product.discountPercentage;
    product.tags = tags || product.tags;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete a product (Admin or Product Owner only)
// DELETE /api/products/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user is admin or product seller
    if (
      !req.user.isAdmin &&
      (!product.seller || product.seller.toString() !== req.user._id.toString())
    ) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await product.deleteOne();
    res.json({ message: 'Product removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create product review
// POST /api/products/:id/reviews
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, title, content, images } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user already reviewed this product
    const alreadyReviewed = product.reviews.find(
      (review) => review.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      return res.status(400).json({ message: 'Product already reviewed' });
    }

    const review = {
      user: req.user._id,
      name: req.user.name,
      rating: Number(rating),
      title,
      content,
      images: images || [],
    };

    product.reviews.push(review);
    product.reviewCount = product.reviews.length;
    product.rating =
      product.reviews.reduce((acc, review) => acc + review.rating, 0) / product.reviews.length;

    await product.save();
    res.status(201).json({ message: 'Review added' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get top rated products
// GET /api/products/top/:count
router.get('/top/:count', async (req, res) => {
  try {
    const count = Number(req.params.count) || 5;
    const products = await Product.find({})
      .sort({ rating: -1 })
      .limit(count);

    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get products by category
// GET /api/products/category/:category
router.get('/category/:category', async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 10;
    const page = Number(req.query.page) || 1;
    const category = req.params.category;

    const count = await Product.countDocuments({ category });
    const products = await Product.find({ category })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all categories
// GET /api/products/categories/all
router.get('/categories/all', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;