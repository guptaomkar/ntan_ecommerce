import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  ShoppingBag,
  User,
  CreditCard,
  Gift,
  Home,
  LogOut,
  ChevronRight,
  Heart,
  Bell,
  Star,
  Tag,
  Map,
  FileText,
  Smartphone,
  HelpCircle,
  Truck,
  Info,
  Receipt,
  Download,
  Filter,
  Calendar,
  CreditCard as CardIcon
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useWishlist } from "@/hooks/use-wishlist";
import { OrderStatus } from "@/hooks/use-notifications";
import { useAuth } from "@/contexts/AuthContext"; // Import the useAuth hook
import apiServices from "@/lib/api/apiServices"; // Correct import for API services
import axios from "axios";

// Extract the needed API services
const { orderAPI, transactionAPI } = apiServices;

// Define the order interface based on how it's stored in localStorage
interface OrderItem {
  id: string | number;
  name: string;
  price: number;
  quantity: number;
  image: string;
  category: string;
  [key: string]: any;
}

interface Order {
  id: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
  }[];
}

// Define payment method interface
interface PaymentMethod {
  id: string;
  type: 'card' | 'upi' | 'netbanking' | 'wallet' | 'cod';
  details: {
    cardType?: string;
    last4?: string;
    upiId?: string;
    bankName?: string;
    walletName?: string;
  };
  isDefault: boolean;
}

// Define transaction interface
interface Transaction {
  id: string;
  orderId: string;
  amount: number;
  status: 'COMPLETED' | 'REFUNDED' | 'FAILED' | 'PENDING';
  method: PaymentMethod;
  date: string;
  transactionId: string;
  platformFee?: number;
  sellerAmount?: number;
  refundedAmount?: number;
}

// Define the Review interface
interface Review {
  id: string;
  productId: string | number;
  orderId?: string;
  user: {
    name: string;
    avatar?: string;
  };
  rating: number;
  date: string;
  title: string;
  content: string;
  helpful: number;
  images?: string[];
}

// Function to load script dynamically
const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
};

const UserDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { wishlistItems } = useWishlist();
  const { isLoggedIn, logout } = useAuth(); // Use the auth context instead
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [activeTab, setActiveTab] = useState("orders");
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userReviews, setUserReviews] = useState<Review[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showReviewsSection, setShowReviewsSection] = useState(false);
  const [userTransactions, setUserTransactions] = useState<Transaction[]>([]);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<PaymentMethod[]>([]);

  useEffect(() => {
    // Check if user is logged in
    if (!isLoggedIn) {
      toast({
        variant: "destructive",
        title: "Please login",
        description: "You need to be logged in to access your account.",
      });
      navigate("/login");
      return;
    }
    
    // Get user info
    const storedUserName = localStorage.getItem("userName");
    if (storedUserName) {
      setUserName(storedUserName);
    }

    // Get additional profile information from localStorage if available
    const storedUserEmail = localStorage.getItem("userEmail");
    if (storedUserEmail) {
      setUserEmail(storedUserEmail);
    }

    const storedUserPhone = localStorage.getItem("userPhone");
    if (storedUserPhone) {
      setUserPhone(storedUserPhone);
    }

    // Load order history
    loadUserOrders();

    // Load user reviews
    loadUserReviews();
    
    // Load unread notifications count
    loadUnreadNotifications();

    // Load payment history
    loadPaymentHistory();

    // Load saved payment methods
    loadSavedPaymentMethods();
  }, [navigate, toast, isLoggedIn]);

  // Load orders from API
  const loadUserOrders = async () => {
    try {
      console.log("Loading user orders...");
      const response = await orderAPI.getMyOrders();
      console.log("Order API response:", response);
      
      if (response.data) {
        // Transform API orders to match our interface if needed
        const formattedOrders = response.data.map(order => {
          // Ensure we capture the order ID in multiple formats for better matching
          const orderId = order._id || order.id;
          console.log(`Processing order with ID: ${orderId}`);
          
          return {
            id: orderId,
            items: order.orderItems || [],
            subtotal: order.itemsPrice || 0,
            shipping: order.shippingPrice || 0,
            tax: order.taxPrice || 0,
            total: order.totalPrice || 0,
            status: order.status,
            createdAt: order.createdAt,
            updatedAt: order.updatedAt,
            statusHistory: order.statusHistory || []
          };
        });
        
        console.log("Formatted orders:", formattedOrders);
        setUserOrders(formattedOrders);
      }
    } catch (error) {
      console.error('Error loading orders from API:', error);
      toast({
        variant: "destructive",
        title: "Failed to load orders",
        description: "There was an error loading your orders. Please try again.",
      });
    }
  };

  // Load user reviews from localStorage and API
  const loadUserReviews = async () => {
    try {
      // First try to get from API
      if (isLoggedIn) {
        try {
          // Add a token header if required for authorization
          const token = JSON.parse(localStorage.getItem("userInfo") || "{}").accessToken;
          const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
          
          console.log("💫 Fetching user reviews with auth config:", config);
          
          // Avoid caching by adding timestamp to URL
          const timestamp = new Date().getTime();
          const response = await axios.get(`/api/reviews/user?_t=${timestamp}`, config);
          
          console.log("💫 User reviews from API response:", response);
          console.log("💫 User reviews from API data:", response.data);
          
          if (response.data && Array.isArray(response.data)) {
            console.log(`💫 Found ${response.data.length} reviews in API response`);
            
            // Format reviews from API to match our Review interface
            const formattedReviews = response.data.map((review: any) => {
              const reviewObj = {
                id: review._id,
                productId: '',
                orderId: review.order || "",
                user: {
                  name: review.user?.name || userName,
                  avatar: review.user?.avatar
                },
                rating: review.rating,
                date: review.createdAt,
                title: review.title || "Product Review",
                content: review.content,
                helpful: review.helpful || 0,
                images: review.images
              };
              
              // Handle the product ID which might be nested or direct
              if (review.product) {
                if (typeof review.product === 'object') {
                  reviewObj.productId = review.product._id;
                } else {
                  reviewObj.productId = review.product;
                }
              }
              
              console.log(`💫 Formatted review: ${JSON.stringify(reviewObj)}`);
              return reviewObj;
            });
            
            console.log(`💫 Setting ${formattedReviews.length} reviews in state`);
            setUserReviews(formattedReviews);
            return;
          }
        } catch (apiError) {
          console.error('Error fetching reviews from API:', apiError);
          console.log('Error details:', apiError.response?.data);
          toast({
            variant: "destructive",
            title: "Failed to load reviews",
            description: `Error: ${apiError.response?.data?.message || apiError.message}`,
          });
        }
      }
      
      // Fall back to localStorage if API fails or user is not logged in
      const reviewsJSON = localStorage.getItem('productReviews');
      if (reviewsJSON) {
        const allReviews: Review[] = JSON.parse(reviewsJSON);
        // Filter reviews made by this user
        const currentUserName = localStorage.getItem("userName");
        if (currentUserName) {
          const userReviews = allReviews.filter(
            review => review.user.name === currentUserName
          );
          console.log("User reviews from localStorage:", userReviews);
          setUserReviews(userReviews);
        }
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
    }
  };
  
  // Load unread notifications count
  const loadUnreadNotifications = () => {
    try {
      const notificationsJSON = localStorage.getItem('userNotifications');
      if (notificationsJSON) {
        const notifications = JSON.parse(notificationsJSON);
        const unreadCount = notifications.filter((notification: any) => !notification.read).length;
        setUnreadNotifications(unreadCount);
      }
    } catch (error) {
      console.error('Error loading notifications from localStorage:', error);
    }
  };

  // Load payment history from API
  const loadPaymentHistory = async () => {
    try {
      console.log("Loading payment history...");
      const response = await transactionAPI.getUserTransactions();
      console.log("Transaction API response:", response);
      
      if (response.data) {
        // Transform API transactions to match our interface if needed
        const formattedTransactions = response.data.map(transaction => {
          const txId = transaction._id || transaction.id;
          const orderId = transaction.orderId || transaction.order?._id || transaction.order?.id;
          
          console.log(`Processing transaction: ${txId}, Order ID: ${orderId}`);
          
          // Extract and format payment method properly
          let formattedMethod: PaymentMethod;
          
          if (transaction.method) {
            // For API responses with method field
            console.log("Transaction has method field:", transaction.method);
            
            // Check if type is missing or undefined
            const methodType = transaction.method.type || 
              (transaction.method.toLowerCase?.().includes('cod') ? 'cod' : 
              transaction.method.toLowerCase?.().includes('card') ? 'card' : 
              transaction.method.toLowerCase?.().includes('upi') ? 'upi' : 
              transaction.method.toLowerCase?.().includes('net') ? 'netbanking' : 'card');
            
            formattedMethod = {
              id: transaction.method.id || `method-${txId}`,
              type: methodType as any,
              details: transaction.method.details || {},
              isDefault: transaction.method.isDefault || false
            };
          } else if (typeof transaction.paymentMethod === 'string') {
            // For string payment methods
            console.log("Transaction has string paymentMethod:", transaction.paymentMethod);
            const methodLower = transaction.paymentMethod.toLowerCase();
            
            if (methodLower.includes('cod') || methodLower.includes('cash')) {
              formattedMethod = {
                id: `method-${txId}`,
                type: 'cod',
                details: {},
                isDefault: false
              };
            } else if (methodLower.includes('card') || methodLower.includes('visa') || methodLower.includes('master')) {
              formattedMethod = {
                id: `method-${txId}`,
                type: 'card',
                details: { cardType: 'Card' },
                isDefault: false
              };
            } else if (methodLower.includes('upi')) {
              formattedMethod = {
                id: `method-${txId}`,
                type: 'upi',
                details: {},
                isDefault: false
              };
            } else {
              // Default to card for unknown methods
              formattedMethod = {
                id: `method-${txId}`,
                type: 'card',
                details: {},
                isDefault: false
              };
            }
          } else {
            // Default payment method when none provided
            console.log("No payment method info found, using default");
            formattedMethod = {
              id: `method-${txId}`,
              type: 'card',
              details: {},
              isDefault: false
            };
          }
          
          console.log("Formatted payment method:", formattedMethod);
          
          return {
            id: txId,
            orderId: orderId,
            amount: transaction.amount,
            status: transaction.status,
            method: formattedMethod,
            date: transaction.createdAt,
            transactionId: transaction.transactionId,
            platformFee: transaction.platformFee,
            sellerAmount: transaction.sellerAmount
          };
        });
        
        console.log("Formatted transactions:", formattedTransactions);
        setUserTransactions(formattedTransactions);
      }
    } catch (error) {
      // Only show error if it's not a 404 (no transactions found)
      if (error.response && error.response.status !== 404) {
        console.error('Error loading payment history from API:', error);
        toast({
          variant: "destructive",
          title: "Failed to load payment history",
          description: "There was an error loading your payment history. Please try again.",
        });
      }
    }
  };
  
  // Load saved payment methods
  const loadSavedPaymentMethods = () => {
    try {
      const methodsJSON = localStorage.getItem('savedPaymentMethods');
      if (methodsJSON) {
        const methods = JSON.parse(methodsJSON);
        setSavedPaymentMethods(methods);
        return;
      }
      
      // Create sample payment methods if none exist
      const sampleMethods: PaymentMethod[] = [
        {
          id: 'pm-123456',
          type: 'card',
          details: {
            cardType: 'Visa',
            last4: '4242'
          },
          isDefault: true
        },
        {
          id: 'pm-789012',
          type: 'upi',
          details: {
            upiId: 'user@okbank'
          },
          isDefault: false
        }
      ];
      
      setSavedPaymentMethods(sampleMethods);
      localStorage.setItem('savedPaymentMethods', JSON.stringify(sampleMethods));
    } catch (error) {
      console.error('Error loading saved payment methods:', error);
    }
  };

  // Handle review deletion
  const handleDeleteReview = async (reviewId: string) => {
    try {
      // First try to delete from API
      if (isLoggedIn) {
        try {
          const token = JSON.parse(localStorage.getItem("userInfo") || "{}").accessToken;
          const config = { headers: { Authorization: `Bearer ${token}` } };
          
          console.log(`💫 Deleting review with ID: ${reviewId}`);
          await axios.delete(`/api/reviews/${reviewId}`, config);
          
          // Update local state after successful API deletion
          setUserReviews(prev => prev.filter(review => review.id !== reviewId));
          
          toast({
            title: "Review deleted",
            description: "Your review has been successfully deleted from database.",
          });
          
          // Refresh reviews from API after deletion
          loadUserReviews();
          return;
        } catch (apiError) {
          console.error('Error deleting review from API:', apiError);
          toast({
            variant: "destructive",
            title: "Failed to delete review from API",
            description: `Using local fallback instead. Error: ${apiError.response?.data?.message || apiError.message}`,
          });
        }
      }
      
      // Fallback to localStorage if API fails or user not logged in
      const reviewsJSON = localStorage.getItem('productReviews');
      if (reviewsJSON) {
        const allReviews: Review[] = JSON.parse(reviewsJSON);
        // Filter out the review to delete
        const updatedReviews = allReviews.filter(review => review.id !== reviewId);
        
        // Update localStorage
        localStorage.setItem('productReviews', JSON.stringify(updatedReviews));
        
        // Update state with filtered user reviews
        const currentUserName = localStorage.getItem("userName");
        if (currentUserName) {
          const updatedUserReviews = updatedReviews.filter(
            review => review.user.name === currentUserName
          );
          setUserReviews(updatedUserReviews);
        }
        
        toast({
          title: "Review deleted",
          description: "Your review has been successfully deleted.",
        });
      }
    } catch (error) {
      console.error('Error deleting review:', error);
      toast({
        variant: "destructive",
        title: "Failed to delete review",
        description: "An error occurred while trying to delete your review.",
      });
    }
  };

  const handleLogout = () => {
    logout(); // Use the logout function from AuthContext
    navigate("/");
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    });
  };

  // Format date string for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Function to generate and download invoice
  const downloadInvoice = (transaction: Transaction) => {
    console.log("Transaction:", transaction);
    console.log("Available orders:", userOrders);
    console.log("Looking for order with ID:", transaction.orderId);
    
    // Try multiple ways to find the matching order
    let order = userOrders.find(order => order.id === transaction.orderId) || 
                userOrders.find(order => order.id.toString() === transaction.orderId.toString()) ||
                userOrders.find(order => order.id.toString() === transaction.orderId) ||
                userOrders.find(order => order.id === transaction.orderId.toString());
    
    // If still not found, try one more approach
    if (!order) {
      // If orderId is an ObjectId, try to match just the ObjectId part
      const orderIdStr = transaction.orderId.toString();
      for (const o of userOrders) {
        const idStr = o.id.toString();
        console.log(`Comparing order ID ${idStr} with transaction.orderId ${orderIdStr}`);
        // Check if either is a substring of the other
        if (idStr.includes(orderIdStr) || orderIdStr.includes(idStr)) {
          order = o;
          console.log("Found matching order by substring:", order);
          break;
        }
      }
    }
    
    if (!order) {
      console.error("Order not found for transaction:", transaction);
      // If no order found, let's create a minimal one based on transaction data
      order = {
        id: transaction.orderId,
        items: [{ 
          id: "unknown", 
          name: "Product", 
          price: transaction.amount, 
          quantity: 1,
          image: "/placeholder.svg",
          category: "Unknown"
        }],
        subtotal: transaction.amount,
        shipping: 0,
        tax: 0,
        total: transaction.amount,
        status: "Unknown" as OrderStatus,
        createdAt: transaction.date,
        updatedAt: transaction.date,
        statusHistory: []
      };
      console.log("Created fallback order:", order);
      
      toast({
        variant: "default",
        title: "Limited order details",
        description: "Showing invoice with limited order details."
      });
    }
    
    // Format the payment method for display
    const paymentMethodDisplay = !transaction.method ? 'Not specified' :
      transaction.method.type === 'cod' ? 'Cash on Delivery' : 'Online Payment';
    
    // Format payment details if available
    const paymentDetails = !transaction.method ? '' :
      transaction.method.type === 'card' ? `${transaction.method.details?.cardType || 'Card'} ending in ${transaction.method.details?.last4 || '****'}` : 
      transaction.method.type === 'upi' ? `UPI (${transaction.method.details?.upiId || 'Unknown'})` : 
      transaction.method.type === 'netbanking' ? `Net Banking (${transaction.method.details?.bankName || 'Unknown'})` : 
      transaction.method.type === 'cod' ? 'Pay when delivered' : '';
    
    // Create HTML content for the invoice
    const invoiceContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice for Order #${order.id}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9f9f9; }
            .receipt { max-width: 800px; margin: 20px auto; padding: 40px; background-color: white; box-shadow: 0 4px 12px rgba(0,0,0,0.1); border-radius: 8px; }
            .header { display: flex; justify-content: space-between; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #eee; }
            .company-info { max-width: 60%; }
            .logo { font-size: 28px; font-weight: bold; margin-bottom: 10px; color: #4F46E5; }
            .invoice-details { text-align: right; }
            .title { font-size: 24px; margin-bottom: 5px; color: #1F2937; font-weight: bold; }
            .invoice-id { color: #6B7280; font-size: 16px; margin-bottom: 5px; }
            .invoice-date { color: #6B7280; font-size: 14px; }
            .details-container { display: flex; justify-content: space-between; margin-bottom: 30px; }
            .detail-box { padding: 15px; background-color: #f9f9f9; border-radius: 6px; flex: 1; margin: 0 10px; }
            .detail-box:first-child { margin-left: 0; }
            .detail-box:last-child { margin-right: 0; }
            .detail-title { font-weight: bold; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px solid #eee; color: #4B5563; }
            .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            .items-table th, .items-table td { padding: 12px 15px; text-align: left; border-bottom: 1px solid #eee; }
            .items-table th { background-color: #f3f4f6; font-weight: bold; color: #4B5563; }
            .item-total { text-align: right; }
            .summary-box { margin-left: auto; width: 300px; background-color: #f3f4f6; padding: 20px; border-radius: 6px; }
            .summary-row { display: flex; justify-content: space-between; padding: 8px 0; }
            .summary-row.total { font-weight: bold; border-top: 2px solid #ddd; padding-top: 12px; margin-top: 8px; font-size: 18px; color: #1F2937; }
            .footer { text-align: center; margin-top: 40px; font-size: 14px; color: #6B7280; padding-top: 20px; border-top: 1px solid #eee; }
            .transaction-info { background-color: #EFF6FF; padding: 15px; border-radius: 6px; margin-top: 20px; border-left: 4px solid #3B82F6; }
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .receipt { box-shadow: none; }
            }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="header">
              <div class="company-info">
                <div class="logo">NTAN Store</div>
                <div>123 Commerce Street, Business Hub</div>
                <div>contact@ntanstore.com</div>
              </div>
              <div class="invoice-details">
                <div class="title">INVOICE</div>
                <div class="invoice-id">Invoice #INV-${transaction.id.substring(0, 8)}</div>
                <div class="invoice-date">Date: ${formatDate(transaction.date)}</div>
                <div class="invoice-date">Order #: ${order.id}</div>
              </div>
            </div>
            
            <div class="details-container">
              <div class="detail-box">
                <div class="detail-title">Bill To</div>
                <div>${userName}</div>
                <div>${userEmail || 'Not provided'}</div>
              </div>
              <div class="detail-box">
                <div class="detail-title">Payment Method</div>
                <div>${paymentMethodDisplay}</div>
                <div>${paymentDetails}</div>
              </div>
              <div class="detail-box">
                <div class="detail-title">Order Status</div>
                <div>${order.status}</div>
              </div>
            </div>
            
            <table class="items-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                ${order.items.map(item => `
                  <tr>
                    <td>${item.name}</td>
                    <td>₹${item.price.toFixed(2)}</td>
                    <td>${item.quantity}</td>
                    <td>₹${(item.price * item.quantity).toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            
            <div class="summary-box">
              <div class="summary-row">
                <span>Subtotal</span>
                <span>₹${order.subtotal.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                <span>Shipping</span>
                <span>₹${order.shipping.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                <span>Tax</span>
                <span>₹${order.tax.toFixed(2)}</span>
              </div>
              <div class="summary-row total">
                <span>Total</span>
                <span>₹${order.total.toFixed(2)}</span>
              </div>
            </div>
            
            <div class="transaction-info">
              <div><strong>Transaction ID:</strong> ${transaction.transactionId || 'N/A'}</div>
              <div><strong>Transaction Date:</strong> ${new Date(transaction.date).toLocaleString()}</div>
              <div><strong>Payment Status:</strong> ${transaction.status || 'Unknown'}</div>
            </div>
            
            <div class="footer">
              <p>Thank you for your business!</p>
              <p>For any questions, please contact support@ntanstore.com</p>
            </div>
          </div>
        </body>
      </html>
    `;
    
    try {
      // Create a Blob with the HTML content
      const blob = new Blob([invoiceContent], { type: 'text/html' });
      
      // Create a URL for the blob
      const url = URL.createObjectURL(blob);
      
      // Create an anchor element and set its attributes for download
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${order.id}.html`;
      
      // Append to the document, click it to trigger download, then remove it
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);
      
      toast({
        title: "Invoice downloaded",
        description: `Invoice for order #${order.id} has been downloaded.`,
      });
    } catch (error) {
      console.error("Error generating invoice:", error);
      toast({
        variant: "destructive",
        title: "Download failed",
        description: "There was an error downloading the invoice. Please try again.",
      });
    }
  };
  
  // Filter transactions by status and date range
  const getFilteredTransactions = () => {
    return userTransactions.filter(transaction => {
      // Filter by status if selected
      if (filterStatus && transaction.status !== filterStatus) {
        return false;
      }
      
      // Filter by date range if selected
      if (startDate && new Date(transaction.date) < new Date(startDate)) {
        return false;
      }
      if (endDate && new Date(transaction.date) > new Date(endDate)) {
        return false;
      }
      
      return true;
    });
  };

  // Display a formatted payment method
  const displayPaymentMethod = (method: PaymentMethod | undefined) => {
    console.log("Displaying payment method:", method);
    
    // Handle undefined or null method
    if (!method) {
      return 'Online Payment';
    }
    
    // Handle string method (for backward compatibility)
    if (typeof method === 'string') {
      const methodLower = method.toLowerCase();
      if (methodLower.includes('cod') || methodLower.includes('cash')) {
        return 'Cash on Delivery';
      } else if (methodLower.includes('upi')) {
        return 'UPI Payment';
      } else if (methodLower.includes('net')) {
        return 'Net Banking';
      } else {
        return 'Online Payment';
      }
    }
    
    // Handle method without type
    if (!method.type) {
      // Try to guess from method object if it's a string-like
      if (method.toString && typeof method.toString === 'function') {
        const methodStr = method.toString().toLowerCase();
        if (methodStr.includes('cod') || methodStr.includes('cash')) {
          return 'Cash on Delivery';
        } else if (methodStr.includes('upi')) {
          return 'UPI Payment';
        } else if (methodStr.includes('net')) {
          return 'Net Banking';
        }
      }
      return 'Online Payment';
    }
    
    // Normal case handling by type
    switch (method.type) {
      case 'card':
        return `${method.details?.cardType || 'Card'} •••• ${method.details?.last4 || '****'}`;
      case 'upi':
        return `UPI (${method.details?.upiId || 'Unknown'})`;
      case 'netbanking':
        return `Net Banking (${method.details?.bankName || 'Unknown'})`;
      case 'wallet':
        return `${method.details?.walletName || 'Unknown'} Wallet`;
      case 'cod':
        return 'Cash on Delivery';
      default:
        // For any other type values
        if (typeof method.type === 'string') {
          if (method.type.toLowerCase().includes('cod') || method.type.toLowerCase().includes('cash')) {
            return 'Cash on Delivery';
          } else if (method.type.toLowerCase().includes('upi')) {
            return 'UPI Payment';
          } else if (method.type.toLowerCase().includes('net')) {
            return 'Net Banking';
          } else if (method.type.toLowerCase().includes('card')) {
            return 'Card Payment';
          }
        }
        return 'Online Payment';
    }
  };

  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">My Account</h1>
          <p className="text-gray-600">Hello, {userName}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar for Desktop */}
          <div className="hidden md:block">
            <Card className="sticky top-24">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-joy-red text-white">
                      {userName.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{userName}</p>
                    <p className="text-sm text-gray-500">Customer</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pb-6 pt-0">
                <nav className="space-y-1">
                  <Button
                    variant={activeTab === "orders" ? "default" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActiveTab("orders")}
                  >
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    My Orders
                  </Button>
                  <Button
                    variant={activeTab === "account" ? "default" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActiveTab("account")}
                  >
                    <User className="mr-2 h-4 w-4" />
                    Account Settings
                  </Button>
                  <Button
                    variant={activeTab === "payments" ? "default" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActiveTab("payments")}
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    Payments
                  </Button>
                  <Button
                    variant={activeTab === "stuff" ? "default" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setActiveTab("stuff")}
                  >
                    <Gift className="mr-2 h-4 w-4" />
                    My Stuff
                  </Button>
                  <Separator className="my-2" />
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </Button>
                </nav>
              </CardContent>
              <CardFooter className="bg-gray-50 rounded-b-lg px-6 py-4">
                <div className="space-y-3 w-full">
                  <h4 className="text-sm font-medium">Frequently Visited</h4>
                  <div className="grid grid-cols-2 gap-2 w-full">
                    {/* <Button variant="outline" size="sm" className="flex items-center justify-start text-xs" asChild>
                      <Link to="/account/track-order">
                        <Truck className="mr-1 h-3 w-3" />
                        Track Order
                      </Link>
                    </Button> */}
                    <Button variant="outline" size="sm" className="flex items-center justify-start text-xs" asChild>
                      <Link to="/help">
                        <HelpCircle className="mr-1 h-3 w-3" />
                        Help Center
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardFooter>
            </Card>
          </div>

          {/* Mobile Tabs */}
          <div className="md:hidden mb-6">
            <Tabs
              defaultValue="orders"
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="orders">Orders</TabsTrigger>
                <TabsTrigger value="account">Account</TabsTrigger>
                <TabsTrigger value="payments">Payments</TabsTrigger>
                <TabsTrigger value="stuff">My Stuff</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Main Content Area */}
          <div className="md:col-span-3">
            {/* Orders Tab */}
            {activeTab === "orders" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <ShoppingBag className="mr-2 h-5 w-5" />
                    My Orders
                  </CardTitle>
                  <CardDescription>
                    Track, view, and manage your order history
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {userOrders.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="rounded-full bg-gray-100 p-6 mb-4">
                        <ShoppingBag className="h-10 w-10 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium mb-2">No orders yet</h3>
                      <p className="text-gray-500 mb-4">Items you purchase will appear here</p>
                      <Button className="bg-joy-red hover:bg-joy-red/90" asChild>
                        <Link to="/">Continue Shopping</Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {userOrders.map((order) => (
                        <div key={order.id} className="border rounded-lg overflow-hidden">
                          <div className="p-4 bg-gray-50 flex justify-between items-center">
                            <div>
                              <p className="font-medium">Order #{order.id}</p>
                              <p className="text-sm text-gray-500">{formatDate(order.createdAt)}</p>
                            </div>
                            <Badge className={
                              order.status === OrderStatus.DELIVERED ? "bg-green-600" : 
                              order.status === OrderStatus.CANCELLED ? "bg-red-600" : 
                              "bg-blue-600"
                            }>
                              {order.status}
                            </Badge>
                          </div>
                          <div className="p-4">
                            <div className="flex items-center gap-4 mb-3">
                              <div className="flex -space-x-2">
                                {order.items.slice(0, 3).map((item, index) => (
                                  <img key={index} src={item.image} alt={item.name} className="w-8 h-8 rounded-full border-2 border-white object-cover" />
                                ))}
                                {order.items.length > 3 && (
                                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium border-2 border-white">
                                    +{order.items.length - 3}
                                  </div>
                                )}
                              </div>
                              <div className="flex-1">
                                <div className="flex justify-between items-start gap-4">
                                  <div>
                                    <h3 className="font-medium text-gray-900">{order.items[0].name}</h3>
                                    {order.items.length > 1 && (
                                      <p className="text-sm text-gray-500">
                                        + {order.items.length - 1} more item{order.items.length > 2 ? 's' : ''}
                                      </p>
                                    )}
                                  </div>
                                  <p className="font-medium">₹{order.total.toFixed(2)}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-gray-500">{order.items.reduce((acc, item) => acc + item.quantity, 0)} items</p>
                              </div>
                            </div>
                            <div className="flex justify-between pt-3 border-t border-gray-100">
                              <Button variant="outline" size="sm" asChild>
                                <Link to={`/account/track-order?id=${order.id}`}>
                                  <Truck className="mr-1 h-4 w-4" />
                                  Track Order
                                </Link>
                              </Button>
                              {order.status === OrderStatus.DELIVERED && (
                                <Button variant="outline" size="sm" asChild>
                                  <Link to={`/account/reviews?orderId=${order.id}`}>
                                    <Star className="mr-1 h-4 w-4" />
                                    Write Review
                                  </Link>
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Account Settings Tab */}
            {activeTab === "account" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="mr-2 h-5 w-5" />
                    Account Settings
                  </CardTitle>
                  <CardDescription>
                    Manage your personal information and preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="border rounded-lg overflow-hidden">
                      <div 
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => navigate("/account/profile")}
                      >
                        <div className="flex items-center">
                          <User className="h-5 w-5 mr-3 text-gray-500" />
                          <div>
                            <h3 className="font-medium">Profile Information</h3>
                            <p className="text-sm text-gray-500">Manage your personal details</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <p className="text-sm font-medium">{userName}</p>
                          {userEmail && <p className="text-xs text-gray-500">{userEmail}</p>}
                          <ChevronRight className="h-5 w-5 text-gray-400" />
                        </div>
                      </div>
                      <Separator />
                      <div 
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => navigate("/account/addresses")}
                      >
                        <div className="flex items-center">
                          <Home className="h-5 w-5 mr-3 text-gray-500" />
                          <div>
                            <h3 className="font-medium">Manage Addresses</h3>
                            <p className="text-sm text-gray-500">Add, edit, or remove delivery addresses</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-400" />
                      </div>
                      <Separator />
                      <div 
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => navigate("/account/pan")}
                      >
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 mr-3 text-gray-500" />
                          <div>
                            <h3 className="font-medium">PAN Card Information</h3>
                            <p className="text-sm text-gray-500">Add or update your PAN details</p>
                          </div>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-400" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Payments Tab */}
            {activeTab === "payments" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="mr-2 h-5 w-5" />
                    Payment History
                  </CardTitle>
                  <CardDescription>
                    View your payment history
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Payment Methods Section */}
                  
                  {/* Payment History Section */}
                  <div>
                    {/* <h3 className="text-lg font-medium mb-4 flex items-center">
                      <Receipt className="mr-2 h-4 w-4" />
                      Transaction History
                    </h3> */}
                    
                    {/* Filter Controls */}
                    <div className="mb-4 flex flex-wrap gap-2 bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center">
                        <label className="mr-2 text-sm font-medium">Status:</label>
                        <select 
                          className="text-sm border rounded-md px-2 py-1"
                          value={filterStatus || ''}
                          onChange={(e) => setFilterStatus(e.target.value || null)}
                        >
                          <option value="">All</option>
                          <option value="completed">Completed</option>
                          <option value="pending">Pending</option>
                          <option value="refunded">Refunded</option>
                          <option value="failed">Failed</option>
                        </select>
                      </div>
                      <div className="flex items-center">
                        <label className="mr-2 text-sm font-medium">From:</label>
                        <input 
                          type="date" 
                          className="text-sm border rounded-md px-2 py-1"
                          value={startDate || ''}
                          onChange={(e) => setStartDate(e.target.value || null)}
                        />
                      </div>
                      <div className="flex items-center">
                        <label className="mr-2 text-sm font-medium">To:</label>
                        <input 
                          type="date" 
                          className="text-sm border rounded-md px-2 py-1"
                          value={endDate || ''}
                          onChange={(e) => setEndDate(e.target.value || null)}
                        />
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="ml-auto"
                        onClick={() => {
                          setFilterStatus(null);
                          setStartDate(null);
                          setEndDate(null);
                        }}
                      >
                        <Filter className="mr-1 h-3 w-3" />
                        Reset Filters
                      </Button>
                    </div>
                    
                    {userTransactions.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="rounded-full bg-gray-100 p-6 mb-4">
                          <Receipt className="h-10 w-10 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium mb-2">No payment history</h3>
                        <p className="text-gray-500 mb-4">Your completed transactions will appear here</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="overflow-x-auto border rounded-lg">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transaction ID</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Method</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {getFilteredTransactions().map((transaction) => (
                                <tr key={transaction.id} className="hover:bg-gray-50">
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {formatDate(transaction.date)}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900">{transaction.transactionId}</div>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div 
                                      className="text-sm font-medium text-blue-600 hover:underline cursor-pointer"
                                      onClick={() => navigate(`/account/track-order?id=${transaction.orderId}`)}
                                    >
                                      #{transaction.orderId}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {displayPaymentMethod(transaction.method)}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900">₹{transaction.amount.toFixed(2)}</div>
                                    {transaction.platformFee && (
                                      <div className="text-xs text-gray-500">
                                        Fee: ₹{transaction.platformFee.toFixed(2)}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                      ${transaction.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 
                                      transaction.status === 'REFUNDED' ? 'bg-amber-100 text-amber-800' :
                                      transaction.status === 'FAILED' ? 'bg-red-100 text-red-800' : 
                                      'bg-blue-100 text-blue-800'}`
                                    }>
                                      {transaction.status}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <div className="flex space-x-2">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-xs flex items-center"
                                        onClick={() => downloadInvoice(transaction)}
                                      >
                                        <Download className="h-3 w-3 mr-1" />
                                        Download Invoice
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* My Stuff Tab */}
            {activeTab === "stuff" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Gift className="mr-2 h-5 w-5" />
                    My Stuff
                  </CardTitle>
                  <CardDescription>
                    Manage your wishlist, reviews, and notifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="border rounded-lg overflow-hidden">
                      <div 
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => setShowReviewsSection(!showReviewsSection)}
                      >
                        <div className="flex items-center">
                          <Star className="h-5 w-5 mr-3 text-gray-500" />
                          <div>
                            <h3 className="font-medium">My Reviews & Ratings</h3>
                            <p className="text-sm text-gray-500">Manage your product reviews</p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <Badge variant="outline" className="mr-2">{userReviews.length} reviews</Badge>
                          <ChevronRight className={`h-5 w-5 text-gray-400 transition-transform ${showReviewsSection ? 'rotate-90' : ''}`} />
                        </div>
                      </div>
                      
                      {/* Display User Reviews - Conditionally shown */}
                      {showReviewsSection && (
                        <div className="border-t border-gray-100 bg-gray-50">
                          <div className="p-4">
                            <h3 className="font-medium flex items-center text-sm text-gray-600">
                              <Star className="h-4 w-4 mr-2 text-yellow-500" />
                              Your Recent Reviews
                            </h3>
                          </div>
                          
                          {userReviews.length === 0 ? (
                            <div className="p-8 text-center bg-white">
                              <div className="rounded-full bg-gray-100 p-4 mx-auto w-fit mb-3">
                                <Star className="h-6 w-6 text-gray-400" />
                              </div>
                              <p className="text-gray-500 mb-3">You haven't written any reviews yet</p>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => navigate("/")}
                              >
                                Browse Products
                              </Button>
                            </div>
                          ) : (
                            <div className="bg-white">
                              {userReviews.map((review) => (
                                <div key={review.id} className="p-4 border-b last:border-b-0">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <h4 className="font-medium">{review.title}</h4>
                                      <div className="flex items-center mt-1 mb-2">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                          <Star
                                            key={i}
                                            className={`h-4 w-4 ${
                                              i < review.rating
                                                ? "text-yellow-400 fill-yellow-400"
                                                : "text-gray-300"
                                            }`}
                                          />
                                        ))}
                                        <span className="text-xs text-gray-500 ml-2">
                                          {formatDate(review.date)}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => navigate(`/product/${review.productId}`)}
                                      >
                                        View Product
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-red-600 border-red-200 hover:bg-red-50"
                                        onClick={() => handleDeleteReview(review.id)}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  </div>
                                  <p className="text-sm text-gray-600 line-clamp-2">{review.content}</p>
                                  {review.images && review.images.length > 0 && (
                                    <div className="flex gap-2 mt-3">
                                      {review.images.slice(0, 3).map((img, idx) => (
                                        <img 
                                          key={idx} 
                                          src={img} 
                                          alt={`Review ${idx + 1}`}
                                          className="w-16 h-16 object-cover rounded"
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                              {userReviews.length > 5 && (
                                <div className="p-3 bg-gray-50 border-t">
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    className="w-full"
                                    onClick={() => navigate("/account/reviews")}
                                  >
                                    View All Reviews ({userReviews.length})
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      
                      <Separator />
                      <div 
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => navigate("/account/notifications")}
                      >
                        <div className="flex items-center">
                          <Bell className="h-5 w-5 mr-3 text-gray-500" />
                          <div>
                            <h3 className="font-medium">All Notifications</h3>
                            <p className="text-sm text-gray-500">Manage your notifications and alerts</p>
                          </div>
                        </div>
                        {unreadNotifications > 0 && (
                          <Badge className="bg-joy-red">{unreadNotifications}</Badge>
                        )}
                      </div>
                      <Separator />
                      <div 
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => navigate("/account/wishlist")}
                      >
                        <div className="flex items-center">
                          <Heart className="h-5 w-5 mr-3 text-gray-500" />
                          <div>
                            <h3 className="font-medium">My Wishlist</h3>
                            <p className="text-sm text-gray-500">View and manage your saved items</p>
                          </div>
                        </div>
                        <Badge variant="outline">{wishlistItems.length} items</Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Mobile Only: Frequent Links and Logout */}
            <div className="md:hidden mt-6 space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Frequently Visited</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    {/* <Button variant="outline" size="sm" className="justify-start" asChild>
                      <Link to="/account/track-order">
                        <Truck className="mr-2 h-4 w-4" />
                        Track Order
                      </Link>
                    </Button> */}
                    <Button variant="outline" size="sm" className="justify-start" asChild>
                      <Link to="/help">
                        <HelpCircle className="mr-2 h-4 w-4" />
                        Help Center
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Button
                variant="outline"
                className="w-full justify-center text-red-600 border-red-200 hover:bg-red-50"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default UserDashboard;