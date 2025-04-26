import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle, TruckIcon, Package, Clock, AlertCircle } from "lucide-react";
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

// Order status options
const ORDER_STATUSES = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled"
};

// Sample order data - in a real app, this would come from an API or backend
const getDummyOrders = () => {
  // Check if orders exist in localStorage
  const ordersFromStorage = localStorage.getItem('userOrders');
  if (ordersFromStorage) {
    try {
      return JSON.parse(ordersFromStorage);
    } catch (e) {
      console.error("Error parsing orders from localStorage:", e);
    }
  }
  
  // Return dummy data if no orders in localStorage
  return [
    {
      id: "10543",
      customer: {
        name: "John Smith",
        email: "john@example.com",
        phone: "+1 (555) 123-4567"
      },
      items: [
        { id: 1, name: "Smartphone Pro X", price: 999.99, quantity: 1 },
        { id: 2, name: "Wireless Earbuds", price: 129.99, quantity: 1 }
      ],
      total: 1129.98,
      status: "Confirmed",
      createdAt: "2023-05-15T10:30:00Z",
      updatedAt: "2023-05-15T14:45:00Z",
      shippingAddress: {
        street: "123 Main St",
        city: "New York",
        state: "NY",
        zipCode: "10001",
        country: "USA"
      },
      paymentMethod: "Credit Card (Visa ****4567)"
    },
    {
      id: "10544",
      customer: {
        name: "Emily Johnson",
        email: "emily@example.com",
        phone: "+1 (555) 987-6543"
      },
      items: [
        { id: 3, name: "Smart Watch", price: 299.99, quantity: 1 }
      ],
      total: 299.99,
      status: "Shipped",
      createdAt: "2023-05-14T15:20:00Z",
      updatedAt: "2023-05-15T09:30:00Z",
      shippingAddress: {
        street: "456 Oak Avenue",
        city: "Los Angeles",
        state: "CA",
        zipCode: "90001",
        country: "USA"
      },
      paymentMethod: "PayPal"
    },
    {
      id: "10545",
      customer: {
        name: "Michael Brown",
        email: "michael@example.com",
        phone: "+1 (555) 456-7890"
      },
      items: [
        { id: 4, name: "Tablet Pro", price: 499.99, quantity: 1 },
        { id: 5, name: "Tablet Case", price: 39.99, quantity: 1 },
        { id: 6, name: "Screen Protector", price: 19.99, quantity: 2 }
      ],
      total: 579.96,
      status: "Processing",
      createdAt: "2023-05-15T08:15:00Z",
      updatedAt: "2023-05-15T08:45:00Z",
      shippingAddress: {
        street: "789 Pine Street",
        city: "Chicago",
        state: "IL",
        zipCode: "60007",
        country: "USA"
      },
      paymentMethod: "Credit Card (Mastercard ****8901)"
    },
    {
      id: "10546",
      customer: {
        name: "Sophia Davis",
        email: "sophia@example.com",
        phone: "+1 (555) 234-5678"
      },
      items: [
        { id: 7, name: "Laptop Pro 16", price: 1899.99, quantity: 1 }
      ],
      total: 1899.99,
      status: "Out for Delivery",
      createdAt: "2023-05-13T12:10:00Z",
      updatedAt: "2023-05-15T11:20:00Z",
      shippingAddress: {
        street: "101 Maple Drive",
        city: "Houston",
        state: "TX",
        zipCode: "77001",
        country: "USA"
      },
      paymentMethod: "Credit Card (Amex ****1234)"
    },
    {
      id: "10547",
      customer: {
        name: "David Wilson",
        email: "david@example.com",
        phone: "+1 (555) 876-5432"
      },
      items: [
        { id: 8, name: "Bluetooth Speaker", price: 89.99, quantity: 2 }
      ],
      total: 179.98,
      status: "Delivered",
      createdAt: "2023-05-12T09:45:00Z",
      updatedAt: "2023-05-14T16:30:00Z",
      shippingAddress: {
        street: "234 Cedar Road",
        city: "Miami",
        state: "FL",
        zipCode: "33101",
        country: "USA"
      },
      paymentMethod: "Apple Pay"
    }
  ];
};

const AdminOrders = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetailOpen, setOrderDetailOpen] = useState(false);
  const { notifications, markAsRead } = useNotifications();
  
  useEffect(() => {
    // Load orders when component mounts
    setOrders(getDummyOrders());
    
    // Mark all admin order notifications as read when this page is accessed
    const adminOrderNotifications = notifications.filter(
      notif => notif.type === NotificationType.ADMIN_ORDER && !notif.read
    );
    
    adminOrderNotifications.forEach(notification => {
      markAsRead(notification.id);
    });
  }, [notifications, markAsRead]);
  
  const handleStatusChange = (orderId, newStatus) => {
    // Update order status in the state
    setOrders(prev => 
      prev.map(order => 
        order.id === orderId 
          ? { 
              ...order, 
              status: newStatus,
              updatedAt: new Date().toISOString()
            } 
          : order
      )
    );
    
    // In a real application, you would also update the backend/database
    
    // Show success toast
    toast({
      title: "Order Status Updated",
      description: `Order #${orderId} status changed to ${newStatus}`,
    });
    
    // Update localStorage if we're using that for storage
    const updatedOrders = orders.map(order => 
      order.id === orderId 
        ? { 
            ...order, 
            status: newStatus,
            updatedAt: new Date().toISOString()
          } 
        : order
    );
    
    // Only save to localStorage if we're using real user orders
    if (localStorage.getItem('userOrders')) {
      localStorage.setItem('userOrders', JSON.stringify(updatedOrders));
    }
  };
  
  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setOrderDetailOpen(true);
  };
  
  const getStatusIcon = (status) => {
    switch(status) {
      case 'Placed':
      case 'Confirmed':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'Processing':
        return <Package className="h-4 w-4 text-purple-500" />;
      case 'Shipped':
        return <TruckIcon className="h-4 w-4 text-orange-500" />;
      case 'Out for Delivery':
        return <TruckIcon className="h-4 w-4 text-yellow-500" />;
      case 'Delivered':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Cancelled':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };
  
  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'Placed':
        return 'bg-blue-100 text-blue-800';
      case 'Confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'Processing':
        return 'bg-purple-100 text-purple-800';
      case 'Shipped':
        return 'bg-orange-100 text-orange-800';
      case 'Out for Delivery':
        return 'bg-yellow-100 text-yellow-800';
      case 'Delivered':
        return 'bg-green-100 text-green-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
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
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>All Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map(order => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">#{order.id}</TableCell>
                      <TableCell>
                        {order.customer?.name || 'N/A'}
                        <div className="text-xs text-gray-500">
                          {order.customer?.email || 'No email'}
                        </div>
                      </TableCell>
                      <TableCell>
                        {formatDate(order.createdAt)}
                        <div className="text-xs text-gray-500">
                          Updated: {formatDate(order.updatedAt)}
                        </div>
                      </TableCell>
                      <TableCell>₹{parseFloat(order.total).toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {getStatusIcon(order.status)}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => viewOrderDetails(order)}
                          >
                            View
                          </Button>
                          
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
                                  onClick={() => handleStatusChange(order.id, status)}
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
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        
        {/* Order Detail Dialog would be here in a complete implementation */}
        
      </div>
      <Footer />
    </>
  );
};

export default AdminOrders; 