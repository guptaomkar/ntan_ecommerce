import mongoose, { Document, Schema } from 'mongoose';
import { SellerApplicationStatus } from './index';

// Define interface for SellerApplication document
export interface ISellerApplication extends Document {
  userId: mongoose.Types.ObjectId;
  businessName: string;
  businessType: string;
  firstName: string;
  lastName: string;
  email: string;
  mobileNumber: string;
  gstNumber: string;
  panNumber: string;
  address: string;
  status: SellerApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  approvedBy?: mongoose.Types.ObjectId; // Company admin who approved the application
  rejectedBy?: mongoose.Types.ObjectId; // Company admin who rejected the application
  sellerType?: 'regular' | 'premium'; // To differentiate types of sellers
  tag?: string;
  documents?: {
    businessProof?: string;
    identityProof?: string;
    addressProof?: string;
  }; // For document verification
}

const SellerApplicationSchema = new Schema<ISellerApplication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
    },
    businessType: {
      type: String,
      required: [true, 'Business type is required'],
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    mobileNumber: {
      type: String,
      required: [true, 'Mobile number is required'],
    },
    gstNumber: {
      type: String,
      required: [true, 'GST number is required'],
    },
    panNumber: {
      type: String,
      required: [true, 'PAN number is required'],
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
    },
    status: {
      type: String,
      enum: Object.values(SellerApplicationStatus),
      default: SellerApplicationStatus.PENDING,
    },
    approvedAt: {
      type: Date,
    },
    rejectedAt: {
      type: Date,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    sellerType: {
      type: String,
      enum: ['regular', 'premium'],
    },
    tag: {
      type: String,
    },
    documents: {
      businessProof: {
        type: String,
      },
      identityProof: {
        type: String,
      },
      addressProof: {
        type: String,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Create indexes for better query performance
SellerApplicationSchema.index({ userId: 1 });
SellerApplicationSchema.index({ status: 1 });
SellerApplicationSchema.index({ email: 1 });
SellerApplicationSchema.index({ createdAt: -1 });

const SellerApplication = mongoose.models.SellerApplication || mongoose.model<ISellerApplication>('SellerApplication', SellerApplicationSchema);

export default SellerApplication;