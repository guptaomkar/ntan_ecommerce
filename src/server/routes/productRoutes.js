import express from 'express';
import Product from '../models/productModel.js';
import { protect, admin, company } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import jwt from 'jsonwebtoken';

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
    
    // Convert seller parameter to user filter
    let userFilter = {};
    if (req.query.seller) {
      console.log(`Filtering products by user ID: ${req.query.seller}`);
      
      // Validate seller ID
      if (mongoose.Types.ObjectId.isValid(req.query.seller)) {
        userFilter = { user: new mongoose.Types.ObjectId(req.query.seller) };
      } else {
        // If not a valid Object ID, treat as a string (likely an issue, but handle gracefully)
        console.warn(`Invalid user/seller ID format: ${req.query.seller}`);
        userFilter = { user: req.query.seller };
      }
    }
    
    console.log("Product filter:", { ...keyword, ...category, ...userFilter });
    
    const count = await Product.countDocuments({ ...keyword, ...category, ...userFilter });
    const products = await Product.find({ ...keyword, ...category, ...userFilter })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    console.log(`Found ${products.length} products matching the criteria`);
    
    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get products created by the authenticated user
// GET /api/products/my-products
router.get('/my-products', protect, async (req, res) => {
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
    
    // Filter by the authenticated user's ID
    const userFilter = { user: req.user._id };
    
    console.log(`Getting products for authenticated user: ${req.user._id}`);
    console.log("Product filter:", { ...keyword, ...category, ...userFilter });
    
    const count = await Product.countDocuments({ ...keyword, ...category, ...userFilter });
    const products = await Product.find({ ...keyword, ...category, ...userFilter })
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    console.log(`Found ${products.length} products for user ${req.user._id}`);
    
    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error("Error fetching user products:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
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

// Create a new product
// POST /api/products
router.post('/', protect, async (req, res) => {
  try {
    // Only company or admin can create products
    if (!req.user.isCompany && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to create products' });
    }

    const {
      name,
      image,
      images,
      brand,
      category,
      categoryId,
      description,
      price,
      originalPrice = 0,
      stock,
      colors,
      variants,
      variantType,
      variantImages,
      specifications,
      specificationSections
    } = req.body;

    // Validation
    if (!name || !category) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if category exists, or create it
    let resolvedCategoryId = categoryId;
    
    if (category && !categoryId) {
      console.log(`Looking for category: ${category} created by user: ${req.user._id}`);
      
      // Try to find an existing category by name and user
      const foundCategory = await Category.findOne({ 
        name: { $regex: new RegExp(`^${category}$`, 'i') },
        user: req.user._id
      });
      
      if (foundCategory) {
        resolvedCategoryId = foundCategory._id;
        console.log(`Found existing category: ${resolvedCategoryId}`);
      } else {
        // Create a new category if it doesn't exist
        console.log(`Creating new category: ${category} for user: ${req.user._id}`);
        const newCategory = new Category({
          name: category,
          slug: category.toLowerCase().replace(/\s+/g, '-'),
          image: "/placeholder.svg",
          bannerImage: "/placeholder.svg",
          user: req.user._id,
          isPublished: true
        });
        
        const savedCategory = await newCategory.save();
        resolvedCategoryId = savedCategory._id;
        console.log(`Created new category with ID: ${resolvedCategoryId}`);
      }
    }

    if (!resolvedCategoryId) {
      return res.status(400).json({ message: 'Category ID is required' });
    }

    // Create the product
    const product = new Product({
      user: req.user._id,
      name,
      image: image || "/placeholder.svg",
      images: images || [],
      brand: brand || "",
      category,
      categoryId: resolvedCategoryId,
      description: description || "",
      price: price || 0,
      originalPrice: originalPrice || 0,
      stock: stock || 0,
      colors: colors || [],
      variants: variants || [],
      variantType: variantType || "size",
      variantImages: variantImages || [],
      specifications: specifications || {},
      specificationSections: specificationSections || []
    });

    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a product
// PUT /api/products/:id
router.put('/:id', protect, async (req, res) => {
  try {
    // Only company or admin can update products
    if (!req.user.isCompany && !req.user.isAdmin) {
      return res.status(403).json({ message: 'Not authorized to update products' });
    }

    const productId = req.params.id;
    
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID format' });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user is authorized to update this product
    // Only the user who created the product or a company admin can update it
    if (product.user.toString() !== req.user._id.toString() && !req.user.isCompany) {
      return res.status(403).json({ message: 'Not authorized to update this product' });
    }

    const {
      name,
      image,
      images,
      brand,
      category,
      categoryId,
      description,
      price,
      originalPrice,
      stock,
      colors,
      variants,
      variantType,
      variantImages,
      specifications,
      specificationSections
    } = req.body;

    // Check if category exists, or create it if needed
    let resolvedCategoryId = categoryId;
    
    if (category && !categoryId) {
      console.log(`CategoryId missing, looking up by name: ${category} for user: ${req.user._id}`);
      
      // Try to find an existing category by name and user
      const foundCategory = await Category.findOne({ 
        name: { $regex: new RegExp(`^${category}$`, 'i') },
        user: req.user._id
      });
      
      if (foundCategory) {
        resolvedCategoryId = foundCategory._id;
        console.log(`Found category by name: ${resolvedCategoryId}`);
      } else {
        // Create a new category if it doesn't exist
        console.log(`Creating new category: ${category} for user: ${req.user._id}`);
        const newCategory = new Category({
          name: category,
          slug: category.toLowerCase().replace(/\s+/g, '-'),
          image: "/placeholder.svg",
          bannerImage: "/placeholder.svg",
          user: req.user._id,
          isPublished: true
        });
        const savedCategory = await newCategory.save();
        resolvedCategoryId = savedCategory._id;
        console.log(`Created new category with ID: ${resolvedCategoryId}`);
      }
    }

    // Update the product
    product.name = name || product.name;
    product.image = image || product.image;
    product.images = images || product.images;
    product.brand = brand || product.brand;
    product.category = category || product.category;
    product.categoryId = resolvedCategoryId || product.categoryId;
    product.description = description || product.description;
    product.price = price || product.price;
    product.originalPrice = originalPrice || product.originalPrice;
    product.stock = stock || product.stock;
    product.colors = colors || product.colors;
    product.variants = variants || product.variants;
    product.variantType = variantType || product.variantType;
    product.variantImages = variantImages || product.variantImages;
    product.specifications = specifications || product.specifications;
    product.specificationSections = specificationSections || product.specificationSections;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ message: 'Server error', error: error.message });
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
    let query = {};
    
    // If user is authenticated, check their role
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await mongoose.model('User').findById(decoded.id).select('-password');
        
        // If normal admin (not company), only show their categories
        if (user && user.isAdmin && !user.isCompany) {
          console.log(`[Categories API] Filtering categories for admin: ${user._id}`);
          query.user = user._id;
        }
      } catch (tokenError) {
        console.error("[Categories API] Token validation error:", tokenError);
        // Continue without filtering if token is invalid
      }
    }
    
    // Use the Category model to get filtered categories
    const categories = await Category.find(query).sort({ name: 1 });
    
    // Log for debugging
    console.log(`[Categories API] Found ${categories.length} categories with filter:`, query);
    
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
    
    // Check if category already exists for this admin
    const existingCategory = await Category.findOne({ 
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      user: req.user._id
    });
    
    if (existingCategory) {
      return res.status(400).json({ message: 'You already have a category with this name' });
    }
    
    // Create slug from name
    const slug = name.toLowerCase().replace(/\s+/g, '-');
    
    // Create new category
    const category = new Category({
      name,
      slug,
      image: image || "/placeholder.svg",
      bannerImage: bannerImage || "/placeholder.svg",
      user: req.user._id,
      isPublished: true
    });
    
    const createdCategory = await category.save();
    
    // Log for debugging
    console.log(`[Categories API] Created new category: ${name} (${createdCategory._id}) for user ${req.user._id}`);
    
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
    if (!req.user.isAdmin && category.user && 
        category.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this category' });
    }
    
    // Update category fields
    if (name) {
      // Check if new name already exists for another category by this admin
      if (name !== category.name) {
        const existingCategory = await Category.findOne({
          name: { $regex: new RegExp(`^${name}$`, 'i') },
          user: req.user._id,
          _id: { $ne: categoryId }
        });
        
        if (existingCategory) {
          return res.status(400).json({ message: 'You already have a category with this name' });
        }
      }
      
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
    if (!req.user.isAdmin && category.user && 
        category.user.toString() !== req.user._id.toString()) {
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