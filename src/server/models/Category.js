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
    default: "https://via.placeholder.com/800x800"
  },
  bannerImage: { 
    type: String,
    default: "https://via.placeholder.com/1470x600"
  },
  companyId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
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

const Category = mongoose.model('Category', categorySchema);

export default Category;
