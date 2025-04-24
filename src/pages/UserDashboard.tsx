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
  Receipt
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
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userPhone, setUserPhone] = useState("");
  const [activeTab, setActiveTab] = useState("orders");
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userReviews, setUserReviews] = useState<Review[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showReviewsSection, setShowReviewsSection] = useState(false);

  useEffect(() => {
    // Check if user is logged in
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    if (!loginStatus) {
      toast({
        variant: "destructive",
        title: "Please login",
        description: "You need to be logged in to access your account.",
      });
      navigate("/login");
      return;
    }
    
    // Set login status and get user info
    setIsLoggedIn(loginStatus);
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
  }, [navigate, toast]);

  // Load orders from localStorage
  const loadUserOrders = () => {
    try {
      const ordersJSON = localStorage.getItem('userOrders');
      if (ordersJSON) {
        const orders = JSON.parse(ordersJSON);
        setUserOrders(orders);
      }
    } catch (error) {
      console.error('Error loading orders from localStorage:', error);
    }
  };

  // Load user reviews from localStorage
  const loadUserReviews = () => {
    try {
      const reviewsJSON = localStorage.getItem('productReviews');
      if (reviewsJSON) {
        const allReviews: Review[] = JSON.parse(reviewsJSON);
        // Filter reviews made by this user
        const currentUserName = localStorage.getItem("userName");
        if (currentUserName) {
          const userReviews = allReviews.filter(
            review => review.user.name === currentUserName
          );
          setUserReviews(userReviews);
        }
      }
    } catch (error) {
      console.error('Error loading reviews from localStorage:', error);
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

  // Handle review deletion
  const handleDeleteReview = (reviewId: string) => {
    try {
      // Get all reviews from localStorage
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
        title: "Error",
        description: "Failed to delete review. Please try again.",
      });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("userName");
    setIsLoggedIn(false);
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
                      <Link to="/track-order">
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
                                <Link to={`/track-order?id=${order.id}`}>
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
                    View your payment history and completed transactions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {userOrders.length === 0 ? (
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
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {userOrders.map((order) => (
                              <tr key={order.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/track-order?id=${order.id}`)}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {formatDate(order.createdAt)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900">#{order.id}</div>
                                  <div className="text-xs text-gray-500">{order.items.length} item(s)</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900">₹{order.total.toFixed(2)}</div>
                                  <div className="text-xs text-gray-500">
                                    Subtotal: ₹{order.subtotal.toFixed(2)}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                    ${order.status === OrderStatus.DELIVERED ? 'bg-green-100 text-green-800' : 
                                    order.status === OrderStatus.CANCELLED ? 'bg-red-100 text-red-800' : 
                                    'bg-blue-100 text-blue-800'}`
                                  }>
                                    {order.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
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
                      <Link to="/track-order">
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