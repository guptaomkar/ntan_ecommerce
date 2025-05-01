import mongoose, { Document, Schema } from 'mongoose';

// Define specification type for product details
export interface ISpecification {
  name: string;
  value: string;
}

// Define specification section type
export interface ISpecificationSection {
  title: string;
  specifications: ISpecification[];
}

// Define variant type
export interface IVariant {
  type: string; // size, color, weight, etc.
  options: string[];
  inventory: Record<string, number>; // Maps option to stock count
}

// Define the main Product document interface
export interface IProduct extends Document {
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  createdBy: mongoose.Types.ObjectId; // Reference to seller who created this product
  categoryId: mongoose.Types.ObjectId;
  stock: number;
  images: string[];
  defaultImageIndex?: number;
  variants?: IVariant[];
  isNew: boolean;
  isSale: boolean;
  isFeatured?: boolean;
  rating: number;
  specifications?: ISpecification[];
  specificationSections?: ISpecificationSection[];
  tags?: string[];
  status: 'active' | 'inactive' | 'draft';
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
}

// Define the schema for Specification
const SpecificationSchema = new Schema<ISpecification>({
  name: {
    type: String,
    required: true
  },
  value: {
    type: String,
    required: true
  }
});

// Define the schema for Specification Section
const SpecificationSectionSchema = new Schema<ISpecificationSection>({
  title: {
    type: String,
    required: true
  },
  specifications: [SpecificationSchema]
});

// Define the schema for Variant
const VariantSchema = new Schema({
  type: {
    type: String,
    required: true
  },
  options: {
    type: [String],
    required: true
  },
  inventory: {
    type: Map,
    of: Number,
    default: {}
  }
});

// Define the main Product schema
const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      index: true
    },
    description: {
      type: String,
      required: [true, 'Product description is required']
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative']
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative']
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Product creator is required']
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required']
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative']
    },
    images: {
      type: [String],
      default: []
    },
    defaultImageIndex: {
      type: Number,
      default: 0
    },
    variants: [VariantSchema],
    isNew: {
      type: Boolean,
      default: true
    },
    isSale: {
      type: Boolean,
      default: false
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    rating: {
      type: Number,
      default: 5,
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot be more than 5']
    },
    specifications: [SpecificationSchema],
    specificationSections: [SpecificationSectionSchema],
    tags: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'draft'],
      default: 'active'
    }
  },
  {
    timestamps: true
  }
);

// Create indexes for better query performance
ProductSchema.index({ createdBy: 1 });
ProductSchema.index({ categoryId: 1 });
ProductSchema.index({ name: 'text', description: 'text', tags: 'text' }); // Text search index
ProductSchema.index({ price: 1 });
ProductSchema.index({ isNew: 1 });
ProductSchema.index({ isSale: 1 });
ProductSchema.index({ isFeatured: 1 });
ProductSchema.index({ status: 1 });
ProductSchema.index({ createdAt: -1 });

// Virtual field for discount percentage
ProductSchema.virtual('discountPercentage').get(function() {
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round((1 - this.price / this.originalPrice) * 100);
  }
  return 0;
});

// Method to check if product is out of stock
ProductSchema.methods.isOutOfStock = function(): boolean {
  // If there are variants, check if all variants are out of stock
  if (this.variants && this.variants.length > 0) {
    let totalVariantStock = 0;
    this.variants.forEach(variant => {
      for (const [, stock] of Object.entries(variant.inventory)) {
        totalVariantStock += stock as number;
      }
    });
    return totalVariantStock === 0;
  }
  
  // Otherwise, check main stock
  return this.stock === 0;
};

const Product = mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);

export default Product;