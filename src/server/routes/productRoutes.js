import express from 'express';
import Product from '../models/productModel.js';
import { protect, admin, company } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Order from '../models/orderModel.js';

const router = express.Router();

// Get all products with filtering, sorting, pagination
// GET /api/products
router.get('/', async (req, res) => {
  try {
    const pageSize = Number(req.query.pageSize) || 10;
    const page = Number(req.query.page) || 1;
    const keyword = req.query.keyword
      ? {
          $or: [
            // Search in product name with flexible word matching - handles multi-word case-insensitive search
            {
              name: {
                $regex: req.query.keyword.split(/\s+/).map(word => `(?=.*${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join(''),
                $options: 'i',
              }
            },
            // Also search in description
            {
              description: {
                $regex: req.query.keyword.split(/\s+/).map(word => `(?=.*${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join(''),
                $options: 'i',
              }
            },
            // Simple substring search for exact matches
            {
              name: {
                $regex: req.query.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                $options: 'i',
              }
            },
            // Search in category
            {
              category: {
                $regex: req.query.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                $options: 'i',
              }
            }
          ]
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
          $or: [
            // Search in product name with flexible word matching - handles multi-word case-insensitive search
            {
              name: {
                $regex: req.query.keyword.split(/\s+/).map(word => `(?=.*${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join(''),
                $options: 'i',
              }
            },
            // Also search in description
            {
              description: {
                $regex: req.query.keyword.split(/\s+/).map(word => `(?=.*${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`).join(''),
                $options: 'i',
              }
            },
            // Simple substring search for exact matches
            {
              name: {
                $regex: req.query.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                $options: 'i',
              }
            },
            // Search in category
            {
              category: {
                $regex: req.query.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                $options: 'i',
              }
            }
          ]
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

// Create a new product (Admin or Company only)
// POST /api/products
router.post('/', protect, async (req, res) => {
  try {
    // Check if user is admin or company
    if (!req.user.isAdmin && !req.user.isCompany) {
      return res.status(401).json({ message: 'Not authorized to create products' });
    }

    const {
      name,
      price,
      originalPrice,
      description,
      image,
      images,
      category,
      categoryId,
      stock,
      colors,
      variantType,
      variants,
      variantImages,
      specificationSections,
      isNew,
      isSale,
    } = req.body;

    // Log the received data structure for debugging
    console.log('Received product data:');
    console.log(`- Name: ${name}`);
    console.log(`- Category: ${category}`);
    console.log(`- CategoryId: ${categoryId}`);
    console.log(`- CategoryId type: ${typeof categoryId}`);
    console.log(`- Variants count: ${variants ? variants.length : 0}`);
    console.log(`- VariantImages count: ${variantImages ? variantImages.length : 0}`);

    // Validate required fields
    if (!name || !price || !category) {
      return res.status(400).json({ 
        message: 'Required fields missing', 
        required: 'name, price, category' 
      });
    }

    // Find category if categoryId is not provided
    let resolvedCategoryId = categoryId;
    
    if (!categoryId) {
      console.log(`CategoryId missing, looking up by name: ${category}`);
      const foundCategory = await Category.findOne({ name: category });
      if (foundCategory) {
        resolvedCategoryId = foundCategory._id;
        console.log(`Found category by name: ${resolvedCategoryId}`);
      } else {
        // Create a new category if it doesn't exist
        console.log(`Creating new category: ${category}`);
        const newCategory = new Category({
          name: category,
          slug: category.toLowerCase().replace(/\s+/g, '-'),
          image: "https://via.placeholder.com/800x800",
          bannerImage: "https://via.placeholder.com/1470x600",
          companyId: req.user._id,
          isPublished: true
        });
        const savedCategory = await newCategory.save();
        resolvedCategoryId = savedCategory._id;
        console.log(`Created new category with ID: ${resolvedCategoryId}`);
      }
    }

    // Create new product
    const product = new Product({
      user: req.user._id, // Associate product with the admin/company user
      name,
      price,
      originalPrice: originalPrice || price,
      description: description || '',
      image: image || (images && images.length > 0 ? images[0] : ''),
      images: images || [],
      category,
      categoryId: resolvedCategoryId, // Use the resolved category ID
      stock: stock || 0,
      colors: colors || [],
      variantType: variantType || 'size',
      variants: variants || [],
      variantImages: variantImages || [],
      specificationSections: specificationSections || [],
      isNew: isNew !== undefined ? isNew : true,
      isSale: isSale !== undefined ? isSale : false,
      rating: 0,
      numReviews: 0,
    });

    const createdProduct = await product.save();
    console.log(`Product created: ${createdProduct.name} (${createdProduct._id}) by user ${req.user._id}`);
    
    res.status(201).json(createdProduct);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      details: error.errors ? Object.keys(error.errors).map(key => ({
        field: key,
        message: error.errors[key].message
      })) : undefined
    });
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

    // Check if user is admin or product owner
    if (
      !req.user.isAdmin &&
      !req.user.isCompany &&
      product.user.toString() !== req.user._id.toString()
    ) {
      return res.status(401).json({ message: 'Not authorized to update this product' });
    }

    const {
      name,
      price,
      originalPrice,
      description,
      image,
      images,
      category,
      categoryId,
      stock,
      colors,
      variantType,
      variants,
      variantImages,
      specificationSections,
      isNew,
      isSale,
    } = req.body;

    // Log the received data for debugging
    console.log('Updating product data:');
    console.log(`- ID: ${req.params.id}`);
    console.log(`- Category: ${category}`);
    console.log(`- CategoryId: ${categoryId}`);
    console.log(`- CategoryId type: ${typeof categoryId}`);
    console.log(`- variantImages count: ${variantImages ? variantImages.length : 0}`);

    // Resolve the category ID if needed
    let resolvedCategoryId = categoryId;
    
    if (category && !categoryId) {
      console.log(`CategoryId missing, looking up by name: ${category}`);
      const foundCategory = await Category.findOne({ name: category });
      if (foundCategory) {
        resolvedCategoryId = foundCategory._id;
        console.log(`Found category by name: ${resolvedCategoryId}`);
      } else {
        // Create a new category if it doesn't exist
        console.log(`Creating new category: ${category}`);
        const newCategory = new Category({
          name: category,
          slug: category.toLowerCase().replace(/\s+/g, '-'),
          image: "https://via.placeholder.com/800x800",
          bannerImage: "https://via.placeholder.com/1470x600",
          companyId: req.user._id,
          isPublished: true
        });
        const savedCategory = await newCategory.save();
        resolvedCategoryId = savedCategory._id;
        console.log(`Created new category with ID: ${resolvedCategoryId}`);
      }
    }

    // Update the product
    product.name = name || product.name;
    product.price = price !== undefined ? price : product.price;
    product.originalPrice = originalPrice !== undefined ? originalPrice : product.originalPrice;
    product.description = description !== undefined ? description : product.description;
    product.image = image || product.image;
    product.images = images || product.images;
    
    if (category) {
      product.category = category;
    }
    
    if (resolvedCategoryId) {
      product.categoryId = resolvedCategoryId;
    }
    
    product.stock = stock !== undefined ? stock : product.stock;
    product.colors = colors || product.colors;
    product.variantType = variantType || product.variantType;
    product.variants = variants || product.variants;
    
    // Handle complex objects
    if (variantImages && Array.isArray(variantImages)) {
      product.variantImages = variantImages;
    }
    
    if (specificationSections && Array.isArray(specificationSections)) {
      product.specificationSections = specificationSections;
    }
    
    product.isNew = isNew !== undefined ? isNew : product.isNew;
    product.isSale = isSale !== undefined ? isSale : product.isSale;

    const updatedProduct = await product.save();
    console.log(`Product updated: ${updatedProduct.name} (${updatedProduct._id}) by user ${req.user._id}`);
    
    res.json(updatedProduct);
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message,
      details: error.errors ? Object.keys(error.errors).map(key => ({
        field: key,
        message: error.errors[key].message
      })) : undefined  
    });
  }
});

// Delete a product (Admin or Product Owner only)
// DELETE /api/products/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    console.log(`DELETE request for product ID: ${req.params.id}`);
    console.log(`Request user:`, {
      id: req.user._id,
      email: req.user.email,
      isAdmin: req.user.isAdmin,
      isCompany: req.user.isCompany
    });

    const product = await Product.findById(req.params.id);

    if (!product) {
      console.log('Product not found');
      return res.status(404).json({ message: 'Product not found' });
    }

    console.log(`Product found:`, {
      id: product._id,
      name: product.name,
      owner: product.user
    });

    // Check if user is admin or product owner
    if (
      !req.user.isAdmin &&
      (!product.user || product.user.toString() !== req.user._id.toString())
    ) {
      console.log('Authorization failed:', {
        userIsAdmin: req.user.isAdmin,
        productUser: product.user,
        requestUserId: req.user._id,
        isOwner: product.user && product.user.toString() === req.user._id.toString()
      });
      return res.status(401).json({ message: 'Not authorized' });
    }

    console.log('Authorization successful - deleting product');
    await product.deleteOne();
    console.log('Product deleted successfully');
    res.json({ message: 'Product removed' });
  } catch (error) {
    console.error('Error in product deletion:', error);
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

    // Verify that the user has purchased the product
    const orders = await Order.find({
      user: req.user._id,
      isPaid: true,
      status: { $in: ['Processing', 'Shipped', 'Delivered'] }
    });

    // Check if any of the orders contain the product
    const hasPurchased = orders.some(order => 
      order.orderItems.some(item => 
        item.product.toString() === req.params.id.toString()
      )
    );

    if (!hasPurchased) {
      return res.status(403).json({ message: 'You can only review products you have purchased' });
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
    const categoryParam = req.params.category;
    
    // Log for debugging
    console.log(`[Products API] Getting products for category: ${categoryParam}`);
    
    // Check if the category parameter is a valid MongoDB ObjectId
    let isValidObjectId = false;
    try {
      isValidObjectId = mongoose.Types.ObjectId.isValid(categoryParam);
      console.log(`[Products API] Is valid ObjectId: ${isValidObjectId}`);
    } catch (err) {
      console.log(`[Products API] Error checking ObjectId: ${err.message}`);
    }
    
    // Try to find the category document (by ID first, then by name or slug)
    let categoryDoc = null;
    try {
      if (isValidObjectId) {
        // First try to find by ID directly if it's a valid ObjectId
        categoryDoc = await Category.findById(categoryParam);
        if (categoryDoc) {
          console.log(`[Products API] Found category by ID: ${categoryDoc.name} (${categoryDoc._id})`);
        }
      }
      
      // If not found by ID, try by name or slug
      if (!categoryDoc) {
        categoryDoc = await Category.findOne({ 
          $or: [
            { name: { $regex: new RegExp(categoryParam, 'i') } },
            { slug: categoryParam.toLowerCase() }
          ] 
        });
        
        if (categoryDoc) {
          console.log(`[Products API] Found category by name/slug: ${categoryDoc.name} (${categoryDoc._id})`);
        } else {
          console.log(`[Products API] No category document found for: ${categoryParam}`);
        }
      }
    } catch (categoryError) {
      console.error(`[Products API] Error finding category: ${categoryError}`);
    }
    
    // Set up filter to search by all possible matching fields
    let filter = {};
    if (categoryDoc) {
      // If we found a category document, search by name, ID, and tags
      filter = {
        $or: [
          // Match by category name (case insensitive)
          { category: { $regex: categoryDoc.name, $options: 'i' } },
          // Match by direct categoryId reference
          { categoryId: categoryDoc._id },
          // Match by tag that includes category name
          { tags: { $elemMatch: { $regex: categoryDoc.name, $options: 'i' } } }
        ]
      };
    } else if (isValidObjectId) {
      // If no category found but ID is valid, search by ID
      filter = {
        $or: [
          { categoryId: categoryParam },
          { category: { $regex: String(categoryParam), $options: 'i' } }
        ]
      };
    } else {
      // If all else fails, just search by the parameter as a name
      filter = { 
        $or: [
          { category: { $regex: String(categoryParam), $options: 'i' } },
          { tags: { $elemMatch: { $regex: String(categoryParam), $options: 'i' } } }
        ]
      };
    }
    
    // Log the filter we're using
    console.log('[Products API] Search filter:', JSON.stringify(filter));
    
    const count = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .limit(pageSize)
      .skip(pageSize * (page - 1))
      .sort({ createdAt: -1 });

    console.log(`[Products API] Found ${products.length} products for category "${categoryParam}"`);
    
    res.json({
      products,
      page,
      pages: Math.ceil(count / pageSize),
      totalCount: count,
    });
  } catch (error) {
    console.error('[Products API] Error getting products by category:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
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