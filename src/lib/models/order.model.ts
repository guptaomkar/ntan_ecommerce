import mongoose, { Document, Schema } from 'mongoose';

// Define the order status enum
export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

// Define order item subdocument interface
export interface IOrderItem extends Document {
  productId: mongoose.Types.ObjectId;
  sellerId: mongoose.Types.ObjectId; // Track which seller's product this is
  name: string;
  price: number;
  quantity: number;
  variantInfo?: {
    color?: string;
    size?: string;
    [key: string]: any;
  };
  image?: string;
}

// Define shipping address subdocument interface
export interface IShippingAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

// Define status history subdocument interface
export interface IStatusHistory {
  status: string;
  timestamp: Date;
  comment?: string;
  updatedBy?: mongoose.Types.ObjectId;
}

// Define the main Order document interface
export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  items: IOrderItem[];
  total: number;
  subtotal: number;
  tax: number;
  shippingFee: number;
  discount?: number;
  status: OrderStatus;
  statusHistory: IStatusHistory[];
  shippingAddress: IShippingAddress;
  paymentMethod: string;
  paymentId?: mongoose.Types.ObjectId;
  notes?: string;
  trackingNumber?: string;
  estimatedDeliveryDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Define the schema for Order Item
const OrderItemSchema = new Schema<IOrderItem>({
  productId: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product ID is required']
  },
  sellerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Seller ID is required']
  },
  name: {
    type: String,
    required: [true, 'Product name is required']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  variantInfo: {
    type: Schema.Types.Mixed
  },
  image: {
    type: String
  }
});

// Define the schema for Shipping Address
const ShippingAddressSchema = new Schema<IShippingAddress>({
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
    required: [true, 'ZIP Code is required']
  },
  country: {
    type: String,
    required: [true, 'Country is required'],
    default: 'India'
  }
});

// Define the schema for Status History
const StatusHistorySchema = new Schema<IStatusHistory>({
  status: {
    type: String,
    enum: Object.values(OrderStatus),
    required: [true, 'Status is required']
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  comment: {
    type: String
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  }
});

// Define the main Order schema
const OrderSchema = new Schema<IOrder>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required']
    },
    items: [OrderItemSchema],
    total: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total cannot be negative']
    },
    subtotal: {
      type: Number,
      required: [true, 'Subtotal is required'],
      min: [0, 'Subtotal cannot be negative']
    },
    tax: {
      type: Number,
      default: 0,
      min: [0, 'Tax cannot be negative']
    },
    shippingFee: {
      type: Number,
      default: 0,
      min: [0, 'Shipping fee cannot be negative']
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative']
    },
    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.PENDING
    },
    statusHistory: [StatusHistorySchema],
    shippingAddress: {
      type: ShippingAddressSchema,
      required: [true, 'Shipping address is required']
    },
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required']
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment'
    },
    notes: {
      type: String
    },
    trackingNumber: {
      type: String
    },
    estimatedDeliveryDate: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Create indexes for better query performance
OrderSchema.index({ userId: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ 'items.sellerId': 1 }); // Index for seller-specific queries

// Virtual to get unique sellers in this order
OrderSchema.virtual('sellers').get(function() {
  const sellerIds = new Set();
  this.items.forEach(item => sellerIds.add(item.sellerId.toString()));
  return Array.from(sellerIds);
});

// Method to check if order contains products from a specific seller
OrderSchema.methods.containsSellerProducts = function(sellerId: string): boolean {
  return this.items.some(item => item.sellerId.toString() === sellerId);
};

const Order = mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);

export default Order;