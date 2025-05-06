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
import { usePayments } from "@/contexts/PaymentContext";
import { toast } from "sonner";

// Function to convert transaction data from API to the format expected by the UI
// This is now in the PaymentContext

// Simple placeholder component for product images
const ProductImage = ({ src, alt, className }) => {
  const [imgError, setImgError] = useState(false);
  
  return imgError ? (
    <div className={`bg-gray-100 flex items-center justify-center ${className}`}>
      <span className="text-xs text-gray-500">No Image</span>
    </div>
  ) : (
    <img 
      src={src} 
      alt={alt}
      className={className}
      onError={() => setImgError(true)}
    />
  );
};

const AdminPayments = () => {
  // No longer need to manage payments state directly - get it from context
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentTab, setCurrentTab] = useState("all");
  const { user } = useAuth();
  
  // Get payment data from the shared context
  const { 
    payments, 
    paymentSummary, 
    loading, 
    error, 
    refreshPayments 
  } = usePayments();
  
  // Filter payments based on tab and search term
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
      
      // Refresh payments data after refund
      await refreshPayments();
      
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
              <p className="text-lg font-bold">{paymentSummary.total.count}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Total Sales</p>
              <p className="text-lg font-bold">₹{paymentSummary.total.amount.toFixed(2)}</p>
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
            <Button 
              variant="outline" 
              size="sm"
              onClick={refreshPayments}
              disabled={loading}
              className="flex items-center gap-2"
            >
              {loading ? 
                <span className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2"></span> :
                <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              }
              Refresh
            </Button>
          </div>
        </div>
        
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <h3 className="font-semibold text-green-700">Successful Payments</h3>
                <p className="text-2xl font-bold">{paymentSummary.successful.count}</p>
                <p className="text-gray-500">₹{paymentSummary.successful.amount.toFixed(2)}</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h3 className="font-semibold text-yellow-700">Pending Payments</h3>
                <p className="text-2xl font-bold">{paymentSummary.pending.count}</p>
                <p className="text-gray-500">₹{paymentSummary.pending.amount.toFixed(2)}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <h3 className="font-semibold text-red-700">Failed Payments</h3>
                <p className="text-2xl font-bold">{paymentSummary.failed.count}</p>
                <p className="text-gray-500">₹{paymentSummary.failed.amount.toFixed(2)}</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-blue-700">Refunded Payments</h3>
                <p className="text-2xl font-bold">{paymentSummary.refunded.count}</p>
                <p className="text-gray-500">₹{paymentSummary.refunded.amount.toFixed(2)}</p>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-700">Platform Fees</h3>
                <p className="text-lg font-medium">₹{paymentSummary.platformFees.toFixed(2)}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-700">Your Earnings</h3>
                <p className="text-lg font-medium text-green-600">₹{paymentSummary.sellerEarnings.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <CardTitle>Transactions</CardTitle>
              <Input 
                placeholder="Search payments..." 
                className="max-w-xs"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={currentTab} onValueChange={setCurrentTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">All Payments</TabsTrigger>
                <TabsTrigger value="successful">Successful</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="failed">Failed</TabsTrigger>
                <TabsTrigger value="refunded">Refunded</TabsTrigger>
              </TabsList>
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
                                <ProductImage 
                                  src={payment.product.image} 
                                  alt={payment.product.name}
                                  className="w-10 h-10 object-cover rounded-md"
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
            </Tabs>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </>
  );
};

export default AdminPayments; 