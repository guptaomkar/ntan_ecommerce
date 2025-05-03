import mongoose from 'mongoose';

const adminRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    tag: {
      type: String,
      enum: ['New Seller', 'Best Seller', ''],
      default: '',
    },
    approvedAt: Date,
    rejectedAt: Date,
    companyInfo: {
      description: String,
      address: String,
      phone: String,
      website: String,
    },
  },
  {
    timestamps: true,
  }
);

const AdminRequest = mongoose.model('AdminRequest', adminRequestSchema);

export default AdminRequest;