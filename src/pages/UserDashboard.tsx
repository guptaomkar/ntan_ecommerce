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
      const response = await orderAPI.getMyOrders();
      if (response.data) {
        // Transform API orders to match our interface if needed
        const formattedOrders = response.data.map(order => ({
          id: order._id,
          items: order.orderItems || [],
          subtotal: order.itemsPrice || 0,
          shipping: order.shippingPrice || 0,
          tax: order.taxPrice || 0,
          total: order.totalPrice || 0,
          status: order.status,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
          statusHistory: order.statusHistory || []
        }));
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
      const response = await transactionAPI.getUserTransactions();
      if (response.data) {
        // Transform API transactions to match our interface if needed
        const formattedTransactions = response.data.map(transaction => ({
          id: transaction._id,
          orderId: transaction.orderId,
          amount: transaction.amount,
          status: transaction.status,
          method: transaction.method,
          date: transaction.createdAt,
          transactionId: transaction.transactionId,
          platformFee: transaction.platformFee,
          sellerAmount: transaction.sellerAmount
        }));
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
    const order = userOrders.find(order => order.id === transaction.orderId);
    if (!order) return;
    
    // In a real app, this would generate a PDF invoice
    // For now, we'll just create a text representation
    const invoiceText = `
INVOICE
-------
Invoice #: INV-${transaction.id}
Date: ${formatDate(transaction.date)}
Transaction ID: ${transaction.transactionId || 'N/A'}

CUSTOMER INFORMATION
-------------------
Name: ${userName}
Email: ${userEmail || 'Not provided'}

ORDER DETAILS
------------
Order #: ${order.id}
Items:
${order.items.map(item => `- ${item.name} x ${item.quantity} = ₹${(item.price * item.quantity).toFixed(2)}`).join('\n')}

PAYMENT SUMMARY
--------------
Subtotal: ₹${order.subtotal.toFixed(2)}
Shipping: ₹${order.shipping.toFixed(2)}
Tax: ₹${order.tax.toFixed(2)}
Total: ₹${order.total.toFixed(2)}

Payment Method: ${!transaction.method ? 'Not specified' :
                transaction.method.type === 'card' ? `${transaction.method.details?.cardType || 'Card'} ending in ${transaction.method.details?.last4 || '****'}` : 
                transaction.method.type === 'upi' ? `UPI (${transaction.method.details?.upiId || 'Unknown'})` : 
                transaction.method.type === 'netbanking' ? `Net Banking (${transaction.method.details?.bankName || 'Unknown'})` : 
                'Cash on Delivery'}
Payment Status: ${transaction.status || 'Unknown'}

Thank you for shopping with us!
    `;
    
    // Create a blob and download it
    const blob = new Blob([invoiceText], {type: 'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${order.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Invoice downloaded",
      description: `Invoice for order #${order.id} has been downloaded.`,
    });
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
    if (!method || !method.type) {
      return 'Unknown payment method';
    }
    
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
        return 'Unknown payment method';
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
                    <Button variant="outline" size="sm" className="flex items-center justify-start text-xs" asChild>
                      <Link to="/account/track-order">
                        <Truck className="mr-1 h-3 w-3" />
                        Track Order
                      </Link>
                    </Button>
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
                    View your payment history and manage payment methods
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Payment Methods Section */}
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-4 flex items-center">
                      <CardIcon className="mr-2 h-4 w-4" />
                      Saved Payment Methods
                    </h3>
                    
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {savedPaymentMethods.map(method => (
                        <div 
                          key={method.id} 
                          className="border rounded-lg p-4 flex flex-col relative"
                        >
                          <div className="flex items-center mb-2">
                            {method.type === 'card' && (
                              <div className="w-10 h-8 bg-blue-600 rounded text-white flex items-center justify-center text-xs mr-2">
                                {method.details.cardType}
                              </div>
                            )}
                            {method.type === 'upi' && (
                              <div className="w-10 h-8 bg-green-600 rounded text-white flex items-center justify-center text-xs mr-2">
                                UPI
                              </div>
                            )}
                            {method.type === 'netbanking' && (
                              <div className="w-10 h-8 bg-purple-600 rounded text-white flex items-center justify-center text-xs mr-2">
                                NET
                              </div>
                            )}
                            <div>
                              <p className="font-medium">{displayPaymentMethod(method)}</p>
                              {method.isDefault && (
                                <span className="text-xs text-green-600">Default</span>
                              )}
                            </div>
                          </div>
                          <div className="flex justify-end mt-2">
                            <Button variant="ghost" size="sm" className="text-xs">
                              Remove
                            </Button>
                            {!method.isDefault && (
                              <Button variant="ghost" size="sm" className="text-xs">
                                Set as Default
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                      
                      {/* Add New Payment Method Button */}
                      <div 
                        className="border border-dashed rounded-lg p-4 flex items-center justify-center cursor-pointer hover:bg-gray-50"
                        onClick={() => navigate("/account/payment-methods/add")}
                      >
                        <div className="text-center">
                          <CreditCard className="h-6 w-6 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm font-medium">Add Payment Method</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <Separator className="my-6" />
                  
                  {/* Payment History Section */}
                  <div>
                    <h3 className="text-lg font-medium mb-4 flex items-center">
                      <Receipt className="mr-2 h-4 w-4" />
                      Transaction History
                    </h3>
                    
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
                          <option value="COMPLETED">Completed</option>
                          <option value="PENDING">Pending</option>
                          <option value="REFUNDED">Refunded</option>
                          <option value="FAILED">Failed</option>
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
                        <div className="overflow-hidden border rounded-lg">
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
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="text-xs flex items-center"
                                      onClick={() => downloadInvoice(transaction)}
                                    >
                                      <Download className="h-3 w-3 mr-1" />
                                      Invoice
                                    </Button>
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
                    <Button variant="outline" size="sm" className="justify-start" asChild>
                      <Link to="/account/track-order">
                        <Truck className="mr-2 h-4 w-4" />
                        Track Order
                      </Link>
                    </Button>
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