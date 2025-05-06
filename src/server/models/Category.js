import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  slug: { 
    type: String, 
    required: true, 
    unique: true 
  },
  image: { 
    type: String,
    default: "/placeholder.svg"
  },
  bannerImage: { 
    type: String,
    default: "/placeholder.svg"
  },
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    required: true
  },
  isPublished: { 
    type: Boolean, 
    default: true 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Create slug from name before saving
categorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-');
  }
  if (this.isModified()) {
    this.updatedAt = Date.now();
  }
  next();
});

// Add indexes for performance
categorySchema.index({ user: 1 }); // Index for user queries
categorySchema.index({ name: 1, user: 1 }, { unique: true }); // Ensure categories are unique per admin

const Category = mongoose.model('Category', categorySchema);

export default Category;
