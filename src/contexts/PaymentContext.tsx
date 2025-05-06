import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import apiServices from "@/lib/api/apiServices";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// Define the payment summary structure
interface PaymentSummary {
  successful: { count: number, amount: number };
  pending: { count: number, amount: number };
  failed: { count: number, amount: number };
  refunded: { count: number, amount: number };
  total: { count: number, amount: number };
  platformFees: number;
  sellerEarnings: number;
}

// Define the context value structure
interface PaymentContextType {
  payments: any[];
  successfulPayments: any[];
  loading: boolean;
  error: string | null;
  paymentSummary: PaymentSummary;
  totalSales: string;
  totalOrders: number;
  refreshPayments: () => Promise<void>;
}

// Create the context with default values
const PaymentContext = createContext<PaymentContextType>({
  payments: [],
  successfulPayments: [],
  loading: false,
  error: null,
  paymentSummary: {
    successful: { count: 0, amount: 0 },
    pending: { count: 0, amount: 0 },
    failed: { count: 0, amount: 0 },
    refunded: { count: 0, amount: 0 },
    total: { count: 0, amount: 0 },
    platformFees: 0,
    sellerEarnings: 0
  },
  totalSales: '₹0.00',
  totalOrders: 0,
  refreshPayments: async () => {},
});

// Format transaction data from API
const formatTransactionData = (transactions: any[]) => {
  return transactions.map((transaction) => {
    const order = transaction.order || {};
    const user = transaction.user || {};
    
    // Determine payment status based on order status first, then fall back to transaction status
    let paymentStatus;
    
    // Map order status to payment status
    if (order.status) {
      switch (order.status.toUpperCase()) {
        case "DELIVERED":
          paymentStatus = "Successful";
          break;
        case "PROCESSING":
          paymentStatus = "Pending";
          break;
        case "CANCELLED":
          paymentStatus = "Failed";
          break;
        case "REFUNDED":
          paymentStatus = "Refunded";
          break;
        default:
          // Fall back to transaction status
          paymentStatus = transaction.status;
          if (paymentStatus === "COMPLETED" || paymentStatus === "completed") paymentStatus = "Successful";
          else if (paymentStatus === "PENDING" || paymentStatus === "pending") paymentStatus = "Pending";
          else if (paymentStatus === "FAILED" || paymentStatus === "failed") paymentStatus = "Failed";
          else if (paymentStatus === "REFUNDED" || paymentStatus === "refunded") paymentStatus = "Refunded";
      }
    } else {
      // Fall back to transaction status if no order status
      paymentStatus = transaction.status;
      if (paymentStatus === "COMPLETED" || paymentStatus === "completed") paymentStatus = "Successful";
      else if (paymentStatus === "PENDING" || paymentStatus === "pending") paymentStatus = "Pending";
      else if (paymentStatus === "FAILED" || paymentStatus === "failed") paymentStatus = "Failed";
      else if (paymentStatus === "REFUNDED" || paymentStatus === "refunded") paymentStatus = "Refunded";
    }
    
    // Format payment method details
    const methodType = transaction.method?.type || "card";
    let methodDetails = "";
    
    if (methodType === "card" && transaction.method?.details) {
      const details = transaction.method.details;
      methodDetails = `${details.cardType || "Card"} ending in ${details.last4 || "****"}`;
    } else if (methodType === "upi" && transaction.method?.details) {
      methodDetails = transaction.method.details.upiId || "";
    } else if (methodType === "netbanking" && transaction.method?.details) {
      methodDetails = transaction.method.details.bankName || "";
    } else if (methodType === "cod") {
      methodDetails = "Cash payment on delivery";
    }
    
    // Extract product information from order items
    const productInfo = {
      name: "Product",
      image: "/placeholder-product.svg",
      price: 0,
      quantity: 0
    };
    
    // Use only the admin's items for this order
    if (order.orderItems && order.orderItems.length > 0) {
      const firstItem = order.orderItems[0];
      if (firstItem.product) {
        // Get the product name
        productInfo.name = firstItem.product.name || "Product";
        
        // Get the product image if available
        if (firstItem.product.images && firstItem.product.images.length > 0 && firstItem.product.images[0]) {
          productInfo.image = firstItem.product.images[0];
        } else if (firstItem.product.image) {
          productInfo.image = firstItem.product.image;
        }
        
        // Get product price and quantity
        productInfo.price = firstItem.price || 0;
        productInfo.quantity = firstItem.quantity || firstItem.qty || 1;
      }
    }

    // Use the admin's portion of the transaction amount
    const amount = transaction.amount || 0;
    const platformFee = transaction.platformFee || 0;
    const sellerAmount = transaction.sellerAmount || 0;

    return {
      id: transaction._id,
      orderId: order._id || "Unknown",
      customer: {
        name: user.name || "Unknown",
        email: user.email || "No email"
      },
      amount: amount,
      status: paymentStatus,
      method: methodType.charAt(0).toUpperCase() + methodType.slice(1),
      cardDetails: methodDetails,
      date: transaction.createdAt,
      transactionId: transaction.transactionId || `TXN-${Math.floor(Math.random() * 1000000000)}`,
      orderStatus: order.status || "Unknown",
      platformFee: platformFee,
      sellerAmount: sellerAmount,
      product: productInfo,
      adminTotal: order.adminTotal || amount
    };
  });
};

// Calculate payment summary
const calculatePaymentSummary = (paymentsList: any[]): PaymentSummary => {
  return paymentsList.reduce((summary, payment) => {
    // Increment count based on status
    if (payment.status === 'Successful') {
      summary.successful.count += 1;
      summary.successful.amount += payment.amount;
      
      // Only increment total amount for successful payments
      summary.total.amount += payment.amount;
    } else if (payment.status === 'Pending') {
      summary.pending.count += 1;
      summary.pending.amount += payment.amount;
    } else if (payment.status === 'Failed') {
      summary.failed.count += 1;
      summary.failed.amount += payment.amount;
    } else if (payment.status === 'Refunded') {
      summary.refunded.count += 1;
      summary.refunded.amount += payment.amount;
    }
    
    // Increment total count for all payments
    summary.total.count += 1;
    
    // Track platform fees and seller earnings
    summary.platformFees += payment.platformFee || 0;
    summary.sellerEarnings += payment.sellerAmount || 0;
    
    return summary;
  }, {
    successful: { count: 0, amount: 0 },
    pending: { count: 0, amount: 0 },
    failed: { count: 0, amount: 0 },
    refunded: { count: 0, amount: 0 },
    total: { count: 0, amount: 0 },
    platformFees: 0,
    sellerEarnings: 0
  });
};

interface PaymentProviderProps {
  children: ReactNode;
}

// Provider component
export const PaymentProvider: React.FC<PaymentProviderProps> = ({ children }) => {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // Derived state
  const successfulPayments = payments.filter(payment => payment.status === "Successful");
  const paymentSummary = calculatePaymentSummary(payments);
  const totalSales = `₹${paymentSummary.successful.amount.toFixed(2)}`;
  const totalOrders = successfulPayments.length;

  const fetchPayments = async () => {
    if (!user?._id) return;
    
    try {
      setLoading(true);
      setError(null);
      console.log("Fetching transactions for admin...");
      
      // Get transactions for current admin
      const response = await apiServices.transactionAPI.getSellerTransactions("");
      
      if (response.data) {
        console.log(`Retrieved ${response.data.length} transactions`);
        // Format the transaction data
        const formattedTransactions = formatTransactionData(response.data);
        
        // Sort transactions by date (newest first)
        const sortedTransactions = formattedTransactions.sort((a, b) => {
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        });
        
        setPayments(sortedTransactions);
      } else {
        console.log("No transaction data returned from API");
        setPayments([]);
      }
    } catch (err: any) {
      console.error("Error fetching transactions:", err);
      setError("Failed to load payment data. Please try again.");
      toast.error("Failed to load payment data: " + (err.response?.data?.message || err.message));
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch payments when the component mounts or when the user changes
  useEffect(() => {
    if (user?._id) {
      fetchPayments();
    }
  }, [user?._id]);

  return (
    <PaymentContext.Provider
      value={{
        payments,
        successfulPayments,
        loading,
        error,
        paymentSummary,
        totalSales,
        totalOrders,
        refreshPayments: fetchPayments
      }}
    >
      {children}
    </PaymentContext.Provider>
  );
};

// Custom hook to use the payment context
export const usePayments = () => useContext(PaymentContext);

export default PaymentContext; 