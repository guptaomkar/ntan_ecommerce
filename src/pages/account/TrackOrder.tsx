import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowLeft, Package, Truck, CheckCircle, AlertCircle, MapPin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useNotifications, OrderStatus } from "@/hooks/use-notifications";
import OrderProgressTracker from "@/components/OrderProgressTracker";
import { toast } from "sonner";
import apiServices from "@/lib/api/apiServices"; // Import the API services
import { Link } from "react-router-dom";

interface OrderItem {
  id: number | string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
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

const TrackOrder = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("id");
  const { updateOrderStatusNotification } = useNotifications();
  
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    if (!loginStatus) {
      toast.error("Please login to track your order");
      navigate("/login");
      return;
    }
    
    setIsLoggedIn(loginStatus);
    
    // Load order from API
    if (orderId) {
      loadOrderDetails(orderId);
    } else {
      setLoading(false);
      setError("No order ID provided");
      toast.error("No order ID provided");
    }
  }, [navigate, orderId]);

  const loadOrderDetails = async (orderId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch order from API
      const response = await apiServices.orderAPI.getOrderById(orderId);
      
      if (response.data) {
        // Transform API response to match our Order interface
        const orderData = response.data;
        setOrder({
          id: orderData._id,
          items: orderData.orderItems || [],
          subtotal: orderData.itemsPrice || 0,
          shipping: orderData.shippingPrice || 0,
          tax: orderData.taxPrice || 0,
          total: orderData.totalPrice || 0,
          status: orderData.status,
          createdAt: orderData.createdAt,
          updatedAt: orderData.updatedAt,
          statusHistory: orderData.statusHistory || []
        });
      } else {
        setError("Order not found");
        toast.error("Order not found");
      }
    } catch (error) {
      console.error("Error loading order details:", error);
      setError("Failed to load order details. Please try again later.");
      toast.error("Failed to load order details");
    } finally {
      setLoading(false);
    }
  };

  // Get status badge based on current status
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PLACED:
        return <Badge className="bg-blue-500">{formatStatus(status)}</Badge>;
      case OrderStatus.CONFIRMED:
        return <Badge className="bg-purple-500">{formatStatus(status)}</Badge>;
      case OrderStatus.SHIPPED:
        return <Badge className="bg-amber-500">{formatStatus(status)}</Badge>;
      case OrderStatus.OUT_FOR_DELIVERY:
        return <Badge className="bg-green-500">{formatStatus(status)}</Badge>;
      case OrderStatus.DELIVERED:
        return <Badge className="bg-green-700">{formatStatus(status)}</Badge>;
      case OrderStatus.CANCELLED:
        return <Badge className="bg-red-500">{formatStatus(status)}</Badge>;
      default:
        return <Badge>{formatStatus(status)}</Badge>;
    }
  };

  // Get icon based on status
  const getStatusIcon = (status: OrderStatus) => {
    // Apply different colors based on status
    const getIconColor = (status: OrderStatus) => {
      switch(status) {
        case OrderStatus.PLACED:
          return "text-blue-500";
        case OrderStatus.CONFIRMED:
          return "text-purple-500";
        case OrderStatus.SHIPPED:
          return "text-amber-500";
        case OrderStatus.OUT_FOR_DELIVERY:
          return "text-yellow-500";
        case OrderStatus.DELIVERED:
          return "text-green-600";
        case OrderStatus.CANCELLED:
          return "text-red-500";
        default:
          return "text-gray-500";
      }
    };
    
    const colorClass = getIconColor(status);
    
    switch (status) {
      case OrderStatus.PLACED:
        return <Package className={`h-5 w-5 ${colorClass}`} />;
      case OrderStatus.CONFIRMED:
        return <Clock className={`h-5 w-5 ${colorClass}`} />;
      case OrderStatus.SHIPPED:
        return <Truck className={`h-5 w-5 ${colorClass}`} />;
      case OrderStatus.OUT_FOR_DELIVERY:
        return <MapPin className={`h-5 w-5 ${colorClass}`} />;
      case OrderStatus.DELIVERED:
        return <CheckCircle className={`h-5 w-5 ${colorClass}`} />;
      case OrderStatus.CANCELLED:
        return <AlertCircle className={`h-5 w-5 ${colorClass}`} />;
      default:
        return <Package className={`h-5 w-5 ${colorClass}`} />;
    }
  };

  // Format status for display
  const formatStatus = (status: OrderStatus): string => {
    return status.replace(/_/g, ' ').split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  // Calculate expected delivery date (5 days from order placed)
  const getExpectedDeliveryDate = () => {
    if (!order) return '';
    
    const createdDate = new Date(order.createdAt);
    const deliveryDate = new Date(createdDate);
    deliveryDate.setDate(deliveryDate.getDate() + 5);
    
    return deliveryDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Update order status (for demonstration purposes)
  const updateOrderStatus = async (newStatus: OrderStatus) => {
    if (!order) return;
    
    try {
      // Update order status on the server
      await apiServices.orderAPI.updateOrderStatus(order.id, newStatus);
      
      // Refresh order details to get the updated status history
      await loadOrderDetails(order.id);
      
      // Create notification for status update
      updateOrderStatusNotification(order.id, newStatus, {
        estimatedDelivery: getExpectedDeliveryDate()
      });
      
      toast.success(`Order status updated to ${formatStatus(newStatus)}`);
    } catch (error) {
      console.error("Error updating order status:", error);
      toast.error("Failed to update order status. Please try again.");
    }
  };

  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center min-h-[400px]">
            <p>Loading order details...</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!order) {
    return (
      <>
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <Button 
            variant="ghost" 
            className="mb-6" 
            onClick={() => navigate("/account")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Account
          </Button>
          
          <Card>
            <CardHeader>
              <CardTitle>Track Order</CardTitle>
              <CardDescription>
                {orderId ? `No order found with ID: ${orderId}` : 'No order ID provided'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <h2 className="text-xl font-semibold mb-2">Order Not Found</h2>
                <p className="text-gray-500 mb-6">
                  {orderId 
                    ? "We couldn't find an order with the provided ID. Please check and try again." 
                    : "Please provide an order ID to track your order."}
                </p>
                <Button 
                  onClick={() => navigate("/account")} 
                  className="bg-joy-red hover:bg-joy-red/90"
                >
                  Back to Account
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate("/account")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Account
        </Button>
        
        {loading ? (
          <Card className="flex items-center justify-center p-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-lg font-medium">Loading order details...</p>
            </div>
          </Card>
        ) : error ? (
          <Card className="p-8">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-bold mb-2">Error Loading Order</h2>
              <p className="text-gray-600 mb-4">{error}</p>
              <Button onClick={() => orderId && loadOrderDetails(orderId)}>
                Try Again
              </Button>
            </div>
          </Card>
        ) : !order ? (
          <Card className="p-8">
            <div className="text-center">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-bold mb-2">Order Not Found</h2>
              <p className="text-gray-600 mb-4">We couldn't find the order you're looking for.</p>
              <Button asChild>
                <Link to="/account">View Your Orders</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <div>
                  <CardTitle>Order #{order.id}</CardTitle>
                  <CardDescription>
                    Placed on {new Date(order.createdAt).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </CardDescription>
                </div>
                <div>
                  {getStatusBadge(order.status)}
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-8">
                {/* Order Progress Tracker */}
                <div className="py-4">
                  <h3 className="text-lg font-medium mb-6">Order Progress</h3>
                  <OrderProgressTracker 
                    currentStatus={order.status}
                    statusHistory={order.statusHistory}
                    showLabels={true}
                    showTimestamps={true}
                  />
                </div>
                
                <Separator />
                
                {/* Order Status Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Order Details</h3>
                  <div className="relative">
                    {/* Status Timeline */}
                    <div className="hidden md:block absolute left-7 top-7 h-[calc(100%-3rem)] w-px bg-gray-200"></div>
                    
                    <div className="space-y-6">
                      {order.statusHistory.map((statusEntry, index) => (
                        <div key={index} className="flex items-start">
                          <div className={`
                            flex items-center justify-center w-14 h-14 rounded-full mr-4 flex-shrink-0
                            ${statusEntry.status === OrderStatus.PLACED ? 'bg-blue-100' :
                              statusEntry.status === OrderStatus.CONFIRMED ? 'bg-purple-100' :
                              statusEntry.status === OrderStatus.SHIPPED ? 'bg-amber-100' :
                              statusEntry.status === OrderStatus.OUT_FOR_DELIVERY ? 'bg-yellow-100' :
                              statusEntry.status === OrderStatus.DELIVERED ? 'bg-green-100' :
                              statusEntry.status === OrderStatus.CANCELLED ? 'bg-red-100' : 'bg-gray-100'}
                          `}>
                            {getStatusIcon(statusEntry.status)}
                          </div>
                          <div>
                            <h4 className="font-medium">{formatStatus(statusEntry.status)}</h4>
                            <p className="text-sm text-gray-500">
                              {new Date(statusEntry.timestamp).toLocaleString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                                hour: 'numeric',
                                minute: 'numeric',
                                hour12: true
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">Expected Delivery</h4>
                    <p className="text-lg">{getExpectedDeliveryDate()}</p>
                  </div>
                </div>
                
                <Separator />
                
                {/* Order Items */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Order Items</h3>
                  <div className="space-y-4">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center space-x-4">
                        <img 
                          src={item.image} 
                          alt={item.name} 
                          className="w-16 h-16 object-cover rounded" 
                        />
                        <div className="flex-1">
                          <h4 className="font-medium">{item.name}</h4>
                          <p className="text-sm text-gray-500">
                            Quantity: {item.quantity} · ₹{item.price.toFixed(2)} each
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">₹{(item.price * item.quantity).toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <Separator />
                
                {/* Order Summary */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Order Summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span>₹{order.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping</span>
                      <span>₹{order.shipping.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax</span>
                      <span>₹{order.tax.toFixed(2)}</span>
                    </div>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>₹{order.total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Admin Controls (for demonstration) */}
                {localStorage.getItem("isAdmin") === "true" && (
                  <>
                    <Separator />
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Admin Controls (Demo)</h3>
                      <p className="text-sm text-gray-500">
                        Use these controls to simulate order status updates and test notifications.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button 
                          variant="outline" 
                          onClick={() => updateOrderStatus(OrderStatus.CONFIRMED)}
                          disabled={order.status === OrderStatus.CONFIRMED}
                        >
                          Confirm Order
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => updateOrderStatus(OrderStatus.SHIPPED)}
                          disabled={order.status === OrderStatus.SHIPPED}
                        >
                          Ship Order
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => updateOrderStatus(OrderStatus.OUT_FOR_DELIVERY)}
                          disabled={order.status === OrderStatus.OUT_FOR_DELIVERY}
                        >
                          Out for Delivery
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => updateOrderStatus(OrderStatus.DELIVERED)}
                          disabled={order.status === OrderStatus.DELIVERED}
                        >
                          Mark as Delivered
                        </Button>
                        <Button 
                          variant="outline" 
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => updateOrderStatus(OrderStatus.CANCELLED)}
                          disabled={order.status === OrderStatus.CANCELLED}
                        >
                          Cancel Order
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </>
  );
};

export default TrackOrder; 