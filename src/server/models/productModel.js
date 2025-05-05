import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    name: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 0,
      max: 5,
    },
    comment: {
      type: String,
    },
    title: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const productSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    name: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      required: true,
    },
    images: [
      {
        type: String,
      },
    ],
    brand: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    reviews: [reviewSchema],
    rating: {
      type: Number,
      required: true,
      default: 0,
    },
    numReviews: {
      type: Number,
      required: true,
      default: 0,
    },
    price: {
      type: Number,
      required: true,
      default: 0,
    },
    originalPrice: {
      type: Number,
      default: 0,
    },
    salePrice: {
      type: Number,
      default: 0,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
    },
    colors: [String],
    variantType: {
      type: String,
      enum: ["size", "weight", "screenSize", "sizeInches"],
      default: "size",
    },
    variants: [String],
    variantImages: {
      type: [{
        color: String,
        variant: String,
        images: [String]
      }],
      default: []
    },
    featured: {
      type: Boolean,
      default: false,
    },
    isNew: {
      type: Boolean,
      default: true,
    },
    isSale: {
      type: Boolean,
      default: false,
    },
    freeShipping: {
      type: Boolean,
      default: false,
    },
    tags: [String],
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    specificationSections: [
      {
        title: String,
        specifications: [
          {
            name: String,
            value: String,
          },
        ],
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Calculate average rating when adding or updating reviews
productSchema.methods.updateRatingStats = async function() {
  const product = this;
  const reviews = product.reviews;
  
  if (reviews.length === 0) {
    product.rating = 0;
    product.numReviews = 0;
    return;
  }
  
  const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
  product.rating = totalRating / reviews.length;
  product.numReviews = reviews.length;
};

// Add or update product review
productSchema.methods.addReview = async function(reviewData) {
  const product = this;
  
  // Check if user already reviewed this product
  const reviewIndex = product.reviews.findIndex(
    (r) => r.user.toString() === reviewData.user.toString()
  );
  
  if (reviewIndex >= 0) {
    // Update existing review
    product.reviews[reviewIndex] = {
      ...product.reviews[reviewIndex].toObject(),
      ...reviewData,
    };
  } else {
    // Add new review
    product.reviews.push(reviewData);
  }
  
  // Update rating statistics
  await product.updateRatingStats();
  return product.save();
};

const Product = mongoose.model('Product', productSchema);

export default Product;