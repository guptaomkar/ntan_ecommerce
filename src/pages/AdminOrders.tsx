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
    setError(null);
    try {
      const response = await apiServices.orderAPI.getAllOrders();
      if (response.data && response.data.orders) {
        // The backend now filters orders for this admin's products
        const adminOrders = response.data.orders;
        console.log(`Fetched ${adminOrders.length} orders filtered for current admin`);
        
        // Check if we need to show payment information
        const ordersWithPayments = await enrichOrdersWithPayments(adminOrders);
        
        setOrders(ordersWithPayments);
      } else {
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
        
        <Card>
          <CardHeader>
            <CardTitle>All Orders</CardTitle>
            <p className="text-sm text-gray-500">
              Showing orders containing products you have added to the store.
            </p>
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
                        <TableCell colSpan={7} className="text-center">No orders found for your products</TableCell>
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
                            {order.adminPortionOnly && (
                              <div className="text-xs text-gray-500 italic">
                                (your portion only)
                              </div>
                            )}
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
                            <div className="flex items-center gap-1.5">
                              {order.payment ? (
                                <span className={`px-2 py-1 rounded-full text-xs font-medium 
                                  ${order.payment.status === 'completed' ? 'bg-green-100 text-green-800' : 
                                    order.payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                                    order.payment.status === 'failed' ? 'bg-red-100 text-red-800' : 
                                    'bg-gray-100 text-gray-800'}`}>
                                  {order.payment.status.charAt(0).toUpperCase() + order.payment.status.slice(1)}
                                </span>
                              ) : order.isPaid ? (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  Paid
                                </span>
                              ) : (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  Unpaid
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => viewOrderDetails(order)}
                              >
                                View Details
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    Update Status
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {Object.values(ORDER_STATUSES).map(status => (
                                    <DropdownMenuItem
                                      key={status}
                                      onClick={() => handleStatusChange(order._id || order.id, status)}
                                      disabled={order.status === status}
                                    >
                                      {status}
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
            )}
          </CardContent>
        </Card>
        
        {/* Order Details Modal/Dialog would go here */}
        {selectedOrder && orderDetailOpen && (
          // Implement order details dialog to show order items and details
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Order Details #{selectedOrder._id || selectedOrder.id}</h2>
                <Button variant="ghost" onClick={() => setOrderDetailOpen(false)}>Close</Button>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold mb-2">Customer Information</h3>
                  <div className="text-sm">
                    <p><span className="font-medium">Name:</span> {selectedOrder.user?.name || 'N/A'}</p>
                    <p><span className="font-medium">Email:</span> {selectedOrder.user?.email || 'N/A'}</p>
                    <p><span className="font-medium">Order Date:</span> {formatDate(selectedOrder.createdAt)}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold mb-2">Shipping Information</h3>
                  <div className="text-sm">
                    {selectedOrder.shippingAddress ? (
                      <>
                        <p>{selectedOrder.shippingAddress.fullName}</p>
                        <p>{selectedOrder.shippingAddress.address}</p>
                        <p>{selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.postalCode}</p>
                        <p>{selectedOrder.shippingAddress.country}</p>
                        <p>{selectedOrder.shippingAddress.phoneNumber}</p>
                      </>
                    ) : (
                      <p>No shipping information available</p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="mt-6">
                <h3 className="font-semibold mb-2">Order Items</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(selectedOrder.orderItems || []).map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <img 
                              src={item.image} 
                              alt={item.name}
                              className="w-10 h-10 object-cover rounded"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "/placeholder.svg";
                              }}
                            />
                            <div>
                              <div>{item.name}</div>
                              {item.color && <div className="text-xs text-gray-500">Color: {item.color}</div>}
                              {item.size && <div className="text-xs text-gray-500">Size: {item.size}</div>}
                              {item.variant && <div className="text-xs text-gray-500">Variant: {item.variant}</div>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>₹{parseFloat(item.price).toFixed(2)}</TableCell>
                        <TableCell>{item.quantity || item.qty || 1}</TableCell>
                        <TableCell>₹{parseFloat((item.price * (item.quantity || item.qty || 1)).toString()).toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              <div className="mt-6 flex justify-between border-t pt-4">
                <div>
                  <h3 className="font-semibold mb-2">Order Summary</h3>
                  <div className="text-sm space-y-1">
                    <p><span className="font-medium">Items:</span> ₹{parseFloat(selectedOrder.itemsPrice || 0).toFixed(2)}</p>
                    <p><span className="font-medium">Shipping:</span> ₹{parseFloat(selectedOrder.shippingPrice || 0).toFixed(2)}</p>
                    <p><span className="font-medium">Tax:</span> ₹{parseFloat(selectedOrder.taxPrice || 0).toFixed(2)}</p>
                    <p className="text-lg font-bold">
                      <span className="font-medium">Total:</span> ₹{parseFloat(selectedOrder.totalPrice || selectedOrder.total || 0).toFixed(2)}
                    </p>
                    {selectedOrder.adminPortionOnly && (
                      <p className="text-sm italic text-gray-500">(This total reflects only your portion of the order)</p>
                    )}
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold mb-2">Payment Details</h3>
                  <div className="text-sm space-y-1">
                    <p><span className="font-medium">Method:</span> {selectedOrder.paymentMethod}</p>
                    <p>
                      <span className="font-medium">Status:</span> {' '}
                      {selectedOrder.payment ? selectedOrder.payment.status : (selectedOrder.isPaid ? 'Paid' : 'Unpaid')}
                    </p>
                    {selectedOrder.isPaid && (
                      <p><span className="font-medium">Paid on:</span> {formatDate(selectedOrder.paidAt)}</p>
                    )}
                    {selectedOrder.payment && selectedOrder.payment.transactionId && (
                      <p><span className="font-medium">Transaction ID:</span> {selectedOrder.payment.transactionId}</p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="mt-6 border-t pt-4">
                <h3 className="font-semibold mb-2">Status History</h3>
                {(selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0) ? (
                  <div className="space-y-2">
                    {selectedOrder.statusHistory.map((statusEntry, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm">
                        <div className="w-32 flex-shrink-0">{formatDate(statusEntry.timestamp)}</div>
                        <div className="flex-grow flex items-center gap-1.5">
                          {getStatusIcon(statusEntry.status)}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(statusEntry.status)}`}>
                            {statusEntry.status}
                          </span>
                        </div>
                        {statusEntry.note && (
                          <div className="text-gray-600">{statusEntry.note}</div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No status history available</p>
                )}
              </div>
              
              <div className="mt-6 pt-4 border-t flex justify-end">
                <Button variant="outline" onClick={() => setOrderDetailOpen(false)}>Close</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
};

export default AdminOrders;