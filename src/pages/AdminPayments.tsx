import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Download, CreditCard, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ORDER_STATUSES } from "./AdminOrders";

// Function to convert order data to payment data
const generatePaymentDataFromOrders = (orders) => {
  return orders.map(order => {
    // Determine payment status based on order status
    let paymentStatus = "Pending";
    if (order.status === "Delivered" || order.status === "Shipped" || order.status === "Out for Delivery") {
      paymentStatus = "Successful";
    } else if (order.status === "Cancelled") {
      paymentStatus = "Refunded";
    } else if (order.status === "Placed" || order.status === "Confirmed" || order.status === "Processing") {
      paymentStatus = "Successful"; // Assuming payment is made at order placement
    }

    // Generate a unique payment ID based on order ID
    const paymentId = `PAY-${order.id}`;

    // Extract payment method if available
    const paymentMethod = order.paymentMethod || "Credit Card";
    
    // Extract card details if available
    const cardDetails = order.paymentMethod || "Card details not available";

    return {
      id: paymentId,
      orderId: order.id,
      customer: {
        name: order.customer?.name || "Unknown",
        email: order.customer?.email || "No email"
      },
      amount: parseFloat(order.total),
      status: paymentStatus,
      method: paymentMethod.split("(")[0].trim(),
      cardDetails: paymentMethod.includes("(") ? paymentMethod.split("(")[1].replace(")", "") : cardDetails,
      date: order.createdAt,
      transactionId: `TXN-${Math.floor(Math.random() * 1000000000)}`,
      orderStatus: order.status
    };
  });
};

// Get orders from local storage or API
const getOrders = () => {
  // Check if orders exist in localStorage
  const ordersFromStorage = localStorage.getItem('userOrders');
  if (ordersFromStorage) {
    try {
      return JSON.parse(ordersFromStorage);
    } catch (e) {
      console.error("Error parsing orders from localStorage:", e);
      return [];
    }
  }

  // If no orders in local storage, return an empty array
  return [];
};

const AdminPayments = () => {
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentTab, setCurrentTab] = useState("all");
  
  useEffect(() => {
    // Load orders from localStorage or API
    const loadedOrders = getOrders();
    setOrders(loadedOrders);
    
    // Generate payment data from orders
    const generatedPayments = generatePaymentDataFromOrders(loadedOrders);
    setPayments(generatedPayments);
    setFilteredPayments(generatedPayments);
  }, []);
  
  useEffect(() => {
    // Apply filters when tab or search term changes
    let filtered = [...payments];
    
    // Apply status filter based on tab
    if (currentTab !== "all") {
      filtered = filtered.filter(payment => payment.status.toLowerCase() === currentTab);
    }
    
    // Apply search filter if search term exists
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(payment => 
        payment.customer.name.toLowerCase().includes(term) ||
        payment.customer.email.toLowerCase().includes(term) ||
        payment.orderId.toLowerCase().includes(term) ||
        payment.id.toLowerCase().includes(term) ||
        (payment.transactionId && payment.transactionId.toLowerCase().includes(term))
      );
    }
    
    setFilteredPayments(filtered);
  }, [currentTab, searchTerm, payments]);
  
  const getPaymentStatusIcon = (status) => {
    switch(status.toLowerCase()) {
      case 'successful':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'refunded':
        return <CreditCard className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };
  
  const getPaymentStatusClass = (status) => {
    switch(status.toLowerCase()) {
      case 'successful':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'refunded':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };
  
  const handleExportPayments = () => {
    // In a real application, this would generate a CSV or Excel file
    alert("This would download a CSV file with payment data in a real application.");
  };
  
  // Function to process refund - updates both payment and order status
  const processRefund = (paymentId, orderId) => {
    // Update payment status
    const updatedPayments = payments.map(payment => 
      payment.id === paymentId 
        ? { ...payment, status: "Refunded" }
        : payment
    );
    setPayments(updatedPayments);
    
    // Update corresponding order in localStorage
    const updatedOrders = orders.map(order => 
      order.id === orderId 
        ? { 
            ...order, 
            status: "Cancelled",
            updatedAt: new Date().toISOString(),
            statusHistory: [
              ...(order.statusHistory || []),
              {
                status: "Cancelled",
                timestamp: new Date().toISOString(),
                note: "Order refunded"
              }
            ]
          }
        : order
    );
    setOrders(updatedOrders);
    
    // Save updated orders to localStorage
    localStorage.setItem('userOrders', JSON.stringify(updatedOrders));
    
    // Show a toast or alert
    alert(`Refund processed for payment ${paymentId}`);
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
            <h1 className="text-2xl font-bold">Payment History</h1>
          </div>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleExportPayments}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
        
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
              <Tabs 
                defaultValue="all" 
                className="w-full" 
                onValueChange={setCurrentTab}
              >
                <TabsList>
                  <TabsTrigger value="all">All Payments</TabsTrigger>
                  <TabsTrigger value="successful">Successful</TabsTrigger>
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                  <TabsTrigger value="failed">Failed</TabsTrigger>
                  <TabsTrigger value="refunded">Refunded</TabsTrigger>
                </TabsList>
              </Tabs>
              
              <div className="relative w-full sm:w-64">
                <Input
                  type="text"
                  placeholder="Search payments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Order Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.length > 0 ? (
                    filteredPayments.map(payment => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">{payment.id}</TableCell>
                        <TableCell>#{payment.orderId}</TableCell>
                        <TableCell>
                          {payment.customer.name}
                          <div className="text-xs text-gray-500">
                            {payment.customer.email}
                          </div>
                        </TableCell>
                        <TableCell>₹{parseFloat(payment.amount).toFixed(2)}</TableCell>
                        <TableCell>
                          {payment.method}
                          <div className="text-xs text-gray-500">
                            {payment.cardDetails}
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(payment.date)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            {getPaymentStatusIcon(payment.status)}
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPaymentStatusClass(payment.status)}`}>
                              {payment.status}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium`}>
                            {payment.orderStatus}
                          </span>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                Actions
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => alert(`View receipt for ${payment.id}`)}>
                                View Receipt
                              </DropdownMenuItem>
                              {payment.status === "Successful" && (
                                <DropdownMenuItem onClick={() => processRefund(payment.id, payment.orderId)}>
                                  Process Refund
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => alert(`View transaction details for ${payment.transactionId}`)}>
                                Transaction Details
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to={`/admin/orders?highlight=${payment.orderId}`}>
                                  View Order Details
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-10 text-gray-500">
                        No payments found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Payment Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-sm text-green-600 font-medium">Successful Payments</div>
                <div className="text-2xl font-bold mt-1">
                  {payments.filter(p => p.status === "Successful").length}
                </div>
                <div className="text-green-600 font-medium mt-1">
                  ₹{payments.filter(p => p.status === "Successful").reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                </div>
              </div>
              
              <div className="bg-yellow-50 p-4 rounded-lg">
                <div className="text-sm text-yellow-600 font-medium">Pending Payments</div>
                <div className="text-2xl font-bold mt-1">
                  {payments.filter(p => p.status === "Pending").length}
                </div>
                <div className="text-yellow-600 font-medium mt-1">
                  ₹{payments.filter(p => p.status === "Pending").reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                </div>
              </div>
              
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-sm text-red-600 font-medium">Failed Payments</div>
                <div className="text-2xl font-bold mt-1">
                  {payments.filter(p => p.status === "Failed").length}
                </div>
                <div className="text-red-600 font-medium mt-1">
                  ₹{payments.filter(p => p.status === "Failed").reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                </div>
              </div>
              
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-sm text-blue-600 font-medium">Refunded Payments</div>
                <div className="text-2xl font-bold mt-1">
                  {payments.filter(p => p.status === "Refunded").length}
                </div>
                <div className="text-blue-600 font-medium mt-1">
                  ₹{payments.filter(p => p.status === "Refunded").reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </>
  );
};

export default AdminPayments; 