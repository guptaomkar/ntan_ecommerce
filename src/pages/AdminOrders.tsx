import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle, TruckIcon, Package, Clock, AlertCircle, AlertTriangle, XCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { RoleIndicator } from "@/components/RoleIndicator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useNotifications, NotificationType } from "@/hooks/use-notifications";
// Import the API services from the TypeScript wrapper
import apiServices from "@/lib/api/apiServices";

// Order status options
const ORDER_STATUSES = {
  PROCESSING: "Processing",
  SHIPPED: "Shipped", 
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded"
};

const AdminOrders = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetailOpen, setOrderDetailOpen] = useState(false);
  const { notifications, markAsRead } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    // Load orders from API when component mounts
    fetchOrders();
    
    // Mark all admin order notifications as read when this page is accessed
    const adminOrderNotifications = notifications.filter(
      notif => notif.type === NotificationType.ADMIN_ORDER && !notif.read
    );
    
    adminOrderNotifications.forEach(notification => {
      markAsRead(notification.id);
    });
  }, [notifications, markAsRead]);

  // Fetch orders from the API
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await apiServices.orderAPI.getAllOrders();
      if (response.data && response.data.orders) {
        // The backend filters orders to only show this admin's products
        const adminOrders = response.data.orders;
        console.log(`Retrieved ${adminOrders.length} orders for this admin`);
        
        // Check if we need to show payment information
        const ordersWithPayments = await enrichOrdersWithPayments(adminOrders);
        
        setOrders(ordersWithPayments);
      } else {
        // Handle empty or invalid response
        setOrders([]);
        console.log('No orders returned from API');
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to load orders. Please try again.");
      toast({
        title: "Error",
        description: "Failed to load orders. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Helper function to add payment information to orders
  const enrichOrdersWithPayments = async (orders) => {
    try {
      // Get all transactions for this admin - pass empty string to use current admin
      const paymentsResponse = await apiServices.transactionAPI.getSellerTransactions("");
      
      if (!paymentsResponse.data) {
        return orders;
      }
      
      const payments = paymentsResponse.data;
      console.log(`Found ${payments.length} payments to enrich ${orders.length} orders`);
      
      // Create a map of order ID to payment details
      const paymentsByOrderId = {};
      payments.forEach(payment => {
        const orderId = payment.orderId?._id || payment.orderId;
        if (orderId) {
          paymentsByOrderId[orderId.toString()] = payment;
        }
      });
      
      // Add payment information to each order
      return orders.map(order => {
        const orderId = order._id || order.id;
        const payment = orderId ? paymentsByOrderId[orderId.toString()] : null;
        
        // Ensure totalPrice is properly available
        const orderTotal = order.totalPrice || 
                           (typeof order.itemsPrice === 'number' ? 
                             order.itemsPrice + (order.taxPrice || 0) + (order.shippingPrice || 0) : 
                             0);
        
        if (payment) {
          return {
            ...order,
            totalPrice: orderTotal,
            payment: {
              id: payment._id,
              status: payment.status,
              method: payment.method?.type || 'Unknown',
              amount: payment.amount,
              date: payment.createdAt,
              transactionId: payment.transactionId
            }
          };
        }
        
        return {
          ...order,
          totalPrice: orderTotal
        };
      });
    } catch (error) {
      console.error("Error enriching orders with payments:", error);
      return orders;
    }
  };
  
  const handleStatusChange = async (orderId, newStatus) => {
    try {
      // Update order status on the server
      await apiServices.orderAPI.updateOrderStatus(orderId, newStatus);
      
      // Update order status in the state
      setOrders(prev => 
        prev.map(order => 
          order._id === orderId || order.id === orderId
            ? { 
                ...order, 
                status: newStatus,
                updatedAt: new Date().toISOString()
              } 
            : order
        )
      );
      
      // Show success toast
      toast({
        title: "Order Status Updated",
        description: `Order #${orderId} status changed to ${newStatus}`,
      });
    } catch (error) {
      console.error("Error updating order status:", error);
      toast({
        title: "Error",
        description: "Failed to update order status. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setOrderDetailOpen(true);
  };
  
  const getStatusIcon = (status) => {
    switch(status) {
      case 'Processing':
        return <Package className="h-4 w-4 text-purple-500" />;
      case 'Shipped':
        return <TruckIcon className="h-4 w-4 text-orange-500" />;
      case 'Out for Delivery':
        return <TruckIcon className="h-4 w-4 text-blue-500" />;
      case 'Delivered':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Cancelled':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'Refunded':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };
  
  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'Processing':
        return 'bg-purple-100 text-purple-800';
      case 'Shipped':
        return 'bg-orange-100 text-orange-800';
      case 'Out for Delivery':
        return 'bg-blue-100 text-blue-800';
      case 'Delivered':
        return 'bg-green-100 text-green-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
      case 'Refunded':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <RoleIndicator requiredRole="admin" />
        
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
            <h1 className="text-2xl font-bold">Order Management</h1>
          </div>
          <Button onClick={fetchOrders}>Refresh Orders</Button>
        </div>
        
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded-md">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-800">
                You're only seeing orders that contain your products. Each admin sees and manages only their own products' orders.
              </p>
            </div>
          </div>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>All Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center p-6">
                <p>Loading orders...</p>
              </div>
            ) : error ? (
              <div className="flex justify-center p-6">
                <p className="text-red-500">{error}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="overflow-x-auto">
                  <div className="h-2 min-w-full">
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="w-full h-full" />
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Order Status</TableHead>
                        <TableHead>Payment Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center">No orders found</TableCell>
                        </TableRow>
                      ) : (
                        orders.map(order => (
                          <TableRow key={order._id || order.id}>
                            <TableCell className="font-medium">#{order._id || order.id}</TableCell>
                            <TableCell>
                              {order.customer?.name || order.user?.name || 'N/A'}
                              <div className="text-xs text-gray-500">
                                {order.customer?.email || order.user?.email || 'No email'}
                              </div>
                            </TableCell>
                            <TableCell>
                              {formatDate(order.createdAt)}
                              <div className="text-xs text-gray-500">
                                {order.updatedAt && `Updated: ${formatDate(order.updatedAt)}`}
                              </div>
                            </TableCell>
                            <TableCell>
                              {order.totalPrice !== undefined
                                ? `₹${parseFloat(order.totalPrice).toFixed(2)}`
                                : order.total !== undefined
                                  ? `₹${parseFloat(order.total).toFixed(2)}`
                                  : `₹0.00`}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                {getStatusIcon(order.status)}
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(order.status)}`}>
                                  {order.status}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {order.payment ? (
                                <div className="flex flex-col gap-1">
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 ${order.payment.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : order.payment.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                    {order.payment.status === 'COMPLETED' ? (
                                      <CheckCircle className="h-3 w-3" />
                                    ) : order.payment.status === 'PENDING' ? (
                                      <AlertTriangle className="h-3 w-3" />
                                    ) : (
                                      <XCircle className="h-3 w-3" />
                                    )}
                                    {order.payment.status}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {order.payment.method} • ₹{order.payment.amount?.toFixed(2)}
                                  </span>
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  {/* Special override for Razorpay payments */}
                                  {order.paymentMethod === 'Razorpay' ? (
                                    <>
                                      <span className="px-2 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 bg-green-100 text-green-800">
                                        <CheckCircle className="h-3 w-3" />
                                        Completed
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        Razorpay • ₹{order.totalPrice?.toFixed(2)}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className={`px-2 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 ${order.paymentStatus === 'Completed' ? 'bg-green-100 text-green-800' : order.paymentStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                        {order.paymentStatus === 'Completed' ? (
                                          <CheckCircle className="h-3 w-3" />
                                        ) : order.paymentStatus === 'Pending' ? (
                                          <AlertTriangle className="h-3 w-3" />
                                        ) : (
                                          <XCircle className="h-3 w-3" />
                                        )}
                                        {order.paymentStatus}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {order.paymentMethod} • ₹{order.totalPrice?.toFixed(2)}
                                      </span>
                                    </>
                                  )}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                {/* <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => viewOrderDetails(order)}
                                >
                                  View
                                </Button> */}
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="secondary" size="sm">
                                      Update Status
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    {Object.values(ORDER_STATUSES).map(status => (
                                      <DropdownMenuItem 
                                        key={status}
                                        disabled={order.status === status}
                                        onClick={() => handleStatusChange(order._id || order.id, status)}
                                      >
                                        <div className="flex items-center gap-2">
                                          {getStatusIcon(status)}
                                          <span>{status}</span>
                                        </div>
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Order Detail Dialog would be here in a complete implementation */}
        
      </div>
      <Footer />
    </>
  );
};

export default AdminOrders;