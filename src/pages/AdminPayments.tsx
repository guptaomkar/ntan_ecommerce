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
// Import ORDER_STATUSES directly
const ORDER_STATUSES = {
  PROCESSING: "Processing",
  SHIPPED: "Shipped", 
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded"
};
// Fix import for transactionAPI
import apiServices from "@/lib/api/apiServices";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// Function to convert transaction data from API to the format expected by the UI
const formatTransactionData = (transactions) => {
  return transactions.map((transaction) => {
    const order = transaction.orderId || {};
    const user = transaction.user || {};
    
    // Determine payment status based on transaction status
    let paymentStatus = transaction.status;
    if (paymentStatus === "COMPLETED") paymentStatus = "Successful";
    else if (paymentStatus === "PENDING") paymentStatus = "Pending";
    else if (paymentStatus === "FAILED") paymentStatus = "Failed";
    else if (paymentStatus === "REFUNDED") paymentStatus = "Refunded";
    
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
      image: "",
      price: 0,
      quantity: 0
    };
    
    if (order.orderItems && order.orderItems.length > 0) {
      const firstItem = order.orderItems[0];
      if (firstItem.product) {
        // Get the product name
        productInfo.name = firstItem.product.name || "Product";
        
        // Get the product image if available
        productInfo.image = firstItem.product.images?.[0] || 
                           firstItem.product.image || 
                           "https://via.placeholder.com/50";
        
        // Get product price and quantity
        productInfo.price = firstItem.price || 0;
        productInfo.quantity = firstItem.qty || 1;
      }
    }

    return {
      id: transaction._id,
      orderId: order._id || "Unknown",
      customer: {
        name: user.name || "Unknown",
        email: user.email || "No email"
      },
      amount: transaction.amount,
      status: paymentStatus,
      method: methodType.charAt(0).toUpperCase() + methodType.slice(1),
      cardDetails: methodDetails,
      date: transaction.createdAt,
      transactionId: transaction.transactionId || `TXN-${Math.floor(Math.random() * 1000000000)}`,
      orderStatus: order.status || "Unknown",
      platformFee: transaction.platformFee,
      sellerAmount: transaction.sellerAmount,
      product: productInfo
    };
  });
};

const AdminPayments = () => {
  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentTab, setCurrentTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  
  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        console.log("Fetching transactions for admin...");
        
        // Get transactions for current admin only (passing empty string to use current admin)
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
          setFilteredPayments(sortedTransactions);
        } else {
          console.log("No transaction data returned from API");
          setPayments([]);
          setFilteredPayments([]);
        }
      } catch (err) {
        console.error("Error fetching transactions:", err);
        setError("Failed to load payment data. Please try again.");
        toast.error("Failed to load payment data");
        setPayments([]);
        setFilteredPayments([]);
      } finally {
        setLoading(false);
      }
    };
    
    if (user?._id) {
      fetchTransactions();
    }
  }, [user]);
  
  useEffect(() => {
    // Apply filters when tab or search term changes
    let filtered = [...payments];
    
    // Apply status filter based on tab
    if (currentTab !== "all") {
      filtered = filtered.filter(payment => payment.status.toLowerCase() === currentTab.toLowerCase());
    }
    
    // Apply search filter if search term exists
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(payment => 
        payment.customer.name.toLowerCase().includes(term) ||
        payment.customer.email.toLowerCase().includes(term) ||
        payment.orderId.toString().toLowerCase().includes(term) ||
        payment.id.toString().toLowerCase().includes(term) ||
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
  
  // Function to process refund
  const processRefund = async (paymentId, orderId) => {
    try {
      // Update payment status
      await apiServices.transactionAPI.updateTransactionStatus(paymentId, "REFUNDED");
      
      // Update local state
      const updatedPayments = payments.map(payment => 
        payment.id === paymentId 
          ? { ...payment, status: "Refunded" }
          : payment
      );
      setPayments(updatedPayments);
      
      // Show a toast notification
      toast.success(`Refund processed for payment ${paymentId}`);
    } catch (error) {
      console.error("Error processing refund:", error);
      toast.error("Failed to process refund. Please try again.");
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
            <h1 className="text-2xl font-bold">Payment History</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-500">Total Orders</p>
              <p className="text-lg font-bold">{payments.filter(p => p.status === "Successful").length}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Total Sales</p>
              <p className="text-lg font-bold">₹{payments.filter(p => p.status === "Successful").reduce((sum, p) => sum + p.amount, 0).toFixed(2)}</p>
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
            
            {loading ? (
              <div className="text-center py-12">
                <p className="text-gray-500">Loading payments...</p>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-500">{error}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Payment ID</TableHead>
                      <TableHead>Order</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product</TableHead>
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
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <img 
                                src={payment.product.image} 
                                alt={payment.product.name}
                                className="w-10 h-10 object-cover rounded-md"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = "https://via.placeholder.com/50";
                                }}
                              />
                              <div>
                                <div className="font-medium">{payment.product.name}</div>
                                {payment.product.quantity > 1 && (
                                  <div className="text-xs text-gray-500">
                                    Qty: {payment.product.quantity}
                                  </div>
                                )}
                              </div>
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
                            <Badge variant="outline" className={getPaymentStatusClass(payment.status)}>
                              <div className="flex items-center gap-1">
                                {getPaymentStatusIcon(payment.status)}
                                <span>{payment.status}</span>
                              </div>
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className={`${payment.orderStatus === "Delivered" ? "text-green-600" : 
                              payment.orderStatus === "Cancelled" ? "text-red-600" : 
                              payment.orderStatus === "Shipped" ? "text-blue-600" : 
                              "text-amber-600"}`}
                            >
                              {payment.orderStatus}
                            </span>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0" aria-label="Open menu">
                                  <span className="sr-only">Open menu</span>
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                  >
                                    <circle cx="12" cy="12" r="1" />
                                    <circle cx="12" cy="5" r="1" />
                                    <circle cx="12" cy="19" r="1" />
                                  </svg>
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
                        <TableCell colSpan={10} className="text-center py-10 text-gray-500">
                          No payments found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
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