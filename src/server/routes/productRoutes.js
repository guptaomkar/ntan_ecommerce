import express from 'express';
import Product from '../models/productModel.js';
import { protect, admin, company } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';
import Category from '../models/Category.js';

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
    // Use the Category model to get all categories
    const categories = await Category.find({}).sort({ name: 1 });
    
    // Log for debugging
    console.log(`[Categories API] Found ${categories.length} categories`);
    
    res.json(categories);
  } catch (error) {
    console.error("[Categories API] Error:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create a new category (Company or Admin only)
// POST /api/products/categories
router.post('/categories', protect, async (req, res) => {
  try {
    // Only company or admin can create categories
    if (!req.user.isCompany && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to create categories' });
    }

    const { name, image, bannerImage } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    
    // Check if category already exists
    const existingCategory = await Category.findOne({ 
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    });
    
    if (existingCategory) {
      return res.status(400).json({ message: 'Category already exists' });
    }
    
    // Create slug from name
    const slug = name.toLowerCase().replace(/\s+/g, '-');
    
    // Create new category
    const category = new Category({
      name,
      slug,
      image: image || "https://via.placeholder.com/800x800",
      bannerImage: bannerImage || "https://via.placeholder.com/1470x600",
      companyId: req.user._id,
      isPublished: true
    });
    
    const createdCategory = await category.save();
    
    // Log for debugging
    console.log(`[Categories API] Created new category: ${name} (${createdCategory._id})`);
    
    res.status(201).json(createdCategory);
  } catch (error) {
    console.error("[Categories API] Create error:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update category (Company or Admin only)
// PUT /api/products/categories/:id
router.put('/categories/:id', protect, async (req, res) => {
  try {
    // Only company or admin can update categories
    if (!req.user.isCompany && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update categories' });
    }
    
    const categoryId = req.params.id;
    const { name, image, bannerImage, isPublished } = req.body;
    
    // Find category by ID
    const category = await Category.findById(categoryId);
    
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    // Check if user is admin or category creator
    if (!req.user.isAdmin && category.companyId && 
        category.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this category' });
    }
    
    // Update category fields
    if (name) {
      category.name = name;
      category.slug = name.toLowerCase().replace(/\s+/g, '-');
    }
    
    if (image) category.image = image;
    if (bannerImage) category.bannerImage = bannerImage;
    if (isPublished !== undefined) category.isPublished = isPublished;
    
    category.updatedAt = Date.now();
    
    const updatedCategory = await category.save();
    
    // Log for debugging
    console.log(`[Categories API] Updated category: ${updatedCategory.name} (${updatedCategory._id})`);
    
    res.json(updatedCategory);
  } catch (error) {
    console.error("[Categories API] Update error:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete category (Company or Admin only)
// DELETE /api/products/categories/:id
router.delete('/categories/:id', protect, async (req, res) => {
  try {
    // Only company or admin can delete categories
    if (!req.user.isCompany && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete categories' });
    }
    
    const categoryId = req.params.id;
    
    // Find category by ID
    const category = await Category.findById(categoryId);
    
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    // Check if user is admin or category creator
    if (!req.user.isAdmin && category.companyId && 
        category.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this category' });
    }
    
    await category.deleteOne();
    
    // Log for debugging
    console.log(`[Categories API] Deleted category: ${category.name} (${category._id})`);
    
    res.json({ message: 'Category removed' });
  } catch (error) {
    console.error("[Categories API] Delete error:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;