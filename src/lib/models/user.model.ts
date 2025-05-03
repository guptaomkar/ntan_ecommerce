import mongoose, { Document, Schema } from 'mongoose';

// Define the Role enum type for clear role assignment
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  COMPANY = 'company'
}

// Define address subdocument interface
export interface IAddress extends Document {
  type: string; // home, work, etc.
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
}

// Define profile info subdocument interface
export interface IProfileInfo extends Document {
  firstName?: string;
  lastName?: string;
  gender?: string;
  dateOfBirth?: Date;
  avatar?: string;
  bio?: string;
}

// Define the main User document interface
export interface IUser extends Document {
  email: string;
  name: string;
  password: string;
  role: UserRole;
  isEmailVerified: boolean;
  phoneNumber?: string;
  profileInfo?: IProfileInfo;
  addresses?: IAddress[];
  wishlist?: mongoose.Types.ObjectId[]; // References to product IDs
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

// Define the schema for Address
const AddressSchema = new Schema<IAddress>(
  {
    type: {
      type: String,
      required: [true, 'Address type is required'],
      default: 'home'
    },
    street: {
      type: String,
      required: [true, 'Street is required']
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    },
    zipCode: {
      type: String,
      required: [true, 'ZIP code is required']
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      default: 'India'
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  }
);

// Define the schema for ProfileInfo
const ProfileInfoSchema = new Schema<IProfileInfo>(
  {
    firstName: {
      type: String
    },
    lastName: {
      type: String
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other']
    },
    dateOfBirth: {
      type: Date
    },
    avatar: {
      type: String
    },
    bio: {
      type: String
    }
  }
);

// Define the main User schema
const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true
    },
    name: {
      type: String,
      required: [true, 'Name is required']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false // Don't include by default in query results
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.USER
    },
    isEmailVerified: {
      type: Boolean,
      default: false
    },
    phoneNumber: {
      type: String
    },
    profileInfo: ProfileInfoSchema,
    addresses: [AddressSchema],
    wishlist: [{
      type: Schema.Types.ObjectId,
      ref: 'Product'
    }],
    lastLoginAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Create indexes for better query performance
UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1 });
UserSchema.index({ isEmailVerified: 1 });

// Method to verify if user is an admin
UserSchema.methods.isAdmin = function(): boolean {
  return this.role === UserRole.ADMIN || this.role === UserRole.COMPANY;
};

// Method to verify if user is a company admin
UserSchema.methods.isCompanyAdmin = function(): boolean {
  return this.role === UserRole.COMPANY;
};

// Method to verify if user is a regular user
UserSchema.methods.isRegularUser = function(): boolean {
  return this.role === UserRole.USER;
};

// Pre-save hook to ensure only one default address
UserSchema.pre('save', function(next) {
  if (this.isModified('addresses')) {
    // If a new address is marked as default, unmark others
    const defaultAddress = this.addresses?.find(address => address.isDefault);
    if (defaultAddress) {
      this.addresses?.forEach(address => {
        if (address._id.toString() !== defaultAddress._id.toString()) {
          address.isDefault = false;
        }
      });
    }
  }
  next();
});

const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;