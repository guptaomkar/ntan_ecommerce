import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Download, CreditCard, CheckCircle, XCircle, AlertTriangle, Printer } from "lucide-react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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
    const order = transaction.order || {};
    const user = transaction.user || {};
    
    // Determine payment status based on order status first, then fall back to transaction status
    let paymentStatus;
    
    // Check if this is a Cash on Delivery order
    const isCashOnDelivery = 
      (transaction.paymentMethod && transaction.paymentMethod.toLowerCase() === 'cash on delivery') || 
      (order.paymentMethod && order.paymentMethod.toLowerCase() === 'cash on delivery') ||
      (transaction.method && transaction.method.type === 'cod');
    
    // Map order status to payment status according to requirements:
    // - Delivered -> Successful
    // - Processing, Shipped, etc. -> Pending (especially for COD)
    // - Cancelled -> Failed
    // - Refunded -> Refunded
    if (order.status) {
      const orderStatus = order.status.toUpperCase();
      switch (orderStatus) {
        case "DELIVERED":
          paymentStatus = "Successful";
          break;
        case "PROCESSING":
        case "PLACED": 
        case "CONFIRMED":
        case "SHIPPED":
        case "OUT FOR DELIVERY":
          paymentStatus = "Pending";
          break;
        case "CANCELLED":
          paymentStatus = "Failed";
          break;
        case "REFUNDED":
          paymentStatus = "Refunded";
          break;
        default:
          // Fall back to transaction status
          paymentStatus = transaction.status;
          if (paymentStatus === "COMPLETED" || paymentStatus === "completed") paymentStatus = "Successful";
          else if (paymentStatus === "PENDING" || paymentStatus === "pending") paymentStatus = "Pending";
          else if (paymentStatus === "FAILED" || paymentStatus === "failed") paymentStatus = "Failed";
          else if (paymentStatus === "REFUNDED" || paymentStatus === "refunded") paymentStatus = "Refunded";
          else paymentStatus = "Pending"; // Default to pending if unknown status
      }
    } else {
      // Fall back to transaction status if no order status
      paymentStatus = transaction.status;
      if (paymentStatus === "COMPLETED" || paymentStatus === "completed") paymentStatus = "Successful";
      else if (paymentStatus === "PENDING" || paymentStatus === "pending") paymentStatus = "Pending";
      else if (paymentStatus === "FAILED" || paymentStatus === "failed") paymentStatus = "Failed";
      else if (paymentStatus === "REFUNDED" || paymentStatus === "refunded") paymentStatus = "Refunded";
      else paymentStatus = "Pending"; // Default to pending if unknown status
    }
    
    // For Cash on Delivery, keep status as Pending until delivered
    if (isCashOnDelivery && order.status && order.status.toUpperCase() !== "DELIVERED" 
        && order.status.toUpperCase() !== "CANCELLED" && order.status.toUpperCase() !== "REFUNDED") {
      paymentStatus = "Pending";
    }
    
    // Format payment method details
    let methodType = transaction.method?.type || "card";
    // Check if this is a Cash on Delivery order based on payment method
    if (isCashOnDelivery) {
      methodType = "cod";
    }
    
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
    
    // Use only the admin's items for this order
    if (order.orderItems && order.orderItems.length > 0) {
      const firstItem = order.orderItems[0];
      if (firstItem.product) {
        // Get the product name
        productInfo.name = firstItem.product.name || "Product";
        
        // Get the product image if available
        productInfo.image = firstItem.product.images?.[0] || 
                           firstItem.product.image || 
                           "/placeholder.svg"; // Use existing placeholder SVG
        
        // Get product price and quantity
        productInfo.price = firstItem.price || 0;
        productInfo.quantity = firstItem.quantity || firstItem.qty || 1;
      }
    }

    // Use the admin's portion of the transaction amount
    const amount = transaction.amount || 0;
    const platformFee = transaction.platformFee || 0;
    const sellerAmount = transaction.sellerAmount || 0;

    return {
      id: transaction._id,
      orderId: order._id || "Unknown",
      customer: {
        name: user.name || "Unknown",
        email: user.email || "No email"
      },
      amount: amount,
      status: paymentStatus,
      method: methodType.charAt(0).toUpperCase() + methodType.slice(1),
      cardDetails: methodDetails,
      date: transaction.createdAt,
      transactionId: transaction.transactionId || `TXN-${Math.floor(Math.random() * 1000000000)}`,
      orderStatus: order.status || "Unknown",
      platformFee: platformFee,
      sellerAmount: sellerAmount,
      product: productInfo,
      // Include admin's total for this order if available
      adminTotal: order.adminTotal || amount,
      // Add a flag to identify Cash on Delivery orders
      isCashOnDelivery: isCashOnDelivery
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
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [isTransactionDetailsOpen, setIsTransactionDetailsOpen] = useState(false);
  
    const fetchTransactions = async () => {
      try {
        setLoading(true);
      setError(null);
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
        
        // Filter out duplicate order IDs, keeping only the most recent transaction per order
        const orderIdMap = new Map();
        const uniqueTransactions = sortedTransactions.filter(transaction => {
          const orderIdStr = transaction.orderId.toString();
          
          // If we haven't seen this order ID before, keep it
          if (!orderIdMap.has(orderIdStr)) {
            orderIdMap.set(orderIdStr, true);
            return true;
          }
          
          // Otherwise, filter it out (it's a duplicate)
          return false;
        });
        
        console.log(`Filtered out ${sortedTransactions.length - uniqueTransactions.length} duplicate order IDs`);
        
        setPayments(uniqueTransactions);
        setFilteredPayments(uniqueTransactions);
      } else {
        console.log("No transaction data returned from API");
        setPayments([]);
        setFilteredPayments([]);
        }
      } catch (err) {
        console.error("Error fetching transactions:", err);
        setError("Failed to load payment data. Please try again.");
      toast.error("Failed to load payment data: " + (err.response?.data?.message || err.message));
      setPayments([]);
      setFilteredPayments([]);
      } finally {
        setLoading(false);
      }
    };
    
  useEffect(() => {
    if (user?._id) {
      fetchTransactions();
    }
  }, [user]);
  
  useEffect(() => {
    // Filter payments based on search term and current tab
    let filtered = payments;

    // Filter by search term if provided
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(payment => 
        payment.id.toLowerCase().includes(searchLower) ||
        payment.customer.name.toLowerCase().includes(searchLower) ||
        payment.customer.email.toLowerCase().includes(searchLower) ||
        payment.orderId.toString().toLowerCase().includes(searchLower) || 
        payment.product.name.toLowerCase().includes(searchLower) ||
        payment.transactionId.toLowerCase().includes(searchLower)
      );
    }

    // Filter by payment status tab
    if (currentTab !== 'all') {
      switch (currentTab) {
        case 'successful':
          filtered = filtered.filter(payment => payment.status === 'Successful');
          break;
        case 'pending':
          // Include all pending payments including COD payments
          filtered = filtered.filter(payment => 
            payment.status === 'Pending' || 
            (payment.method.toLowerCase() === 'cod' && payment.orderStatus !== 'Cancelled' && payment.orderStatus !== 'Refunded' && payment.orderStatus !== 'Delivered')
          );
          break;
        case 'failed':
          filtered = filtered.filter(payment => payment.status === 'Failed' || payment.orderStatus === 'Cancelled');
          break;
        case 'refunded':
          filtered = filtered.filter(payment => payment.status === 'Refunded' || payment.orderStatus === 'Refunded');
          break;
        default:
          break;
      }
    }
    
    setFilteredPayments(filtered);
  }, [searchTerm, currentTab, payments]);
  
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
      await apiServices.transactionAPI.updateTransactionStatus(paymentId, "refunded");
      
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
  
  // Calculate summary statistics for payment dashboard
  const calculatePaymentSummary = (paymentsList) => {
    return paymentsList.reduce((summary, payment) => {
      // Increment count based on status
      if (payment.status === 'Successful') {
        summary.successful.count += 1;
        summary.successful.amount += payment.amount;
      } else if (payment.status === 'Pending') {
        summary.pending.count += 1;
        summary.pending.amount += payment.amount;
      } else if (payment.status === 'Failed') {
        summary.failed.count += 1;
        summary.failed.amount += payment.amount;
      } else if (payment.status === 'Refunded') {
        summary.refunded.count += 1;
        summary.refunded.amount += payment.amount;
      }
      
      // Increment total count (always count all payments)
      summary.total.count += 1;
      
      // For total amount, only count successful payments
      if (payment.status === 'Successful') {
        summary.totalSuccessfulAmount += payment.amount;
      }
      
      // Track platform fees and seller earnings
      summary.platformFees += payment.platformFee || 0;
      summary.sellerEarnings += payment.sellerAmount || 0;
      
      return summary;
    }, {
      successful: { count: 0, amount: 0 },
      pending: { count: 0, amount: 0 },
      failed: { count: 0, amount: 0 },
      refunded: { count: 0, amount: 0 },
      total: { count: 0, amount: 0 },
      totalSuccessfulAmount: 0,
      platformFees: 0,
      sellerEarnings: 0
    });
  };
  
  // Get payment summary data
  const paymentSummary = calculatePaymentSummary(payments);
  
  // Function to open receipt dialog
  const handleViewReceipt = (payment) => {
    setSelectedPayment(payment);
    setIsReceiptOpen(true);
  };

  // Function to open transaction details dialog
  const handleViewTransactionDetails = (payment) => {
    setSelectedPayment(payment);
    setIsTransactionDetailsOpen(true);
  };

  // Function to print receipt
  const printReceipt = () => {
    if (!selectedPayment) return;
    
    const receiptContent = document.getElementById('receipt-content');
    if (receiptContent) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt for Order #${selectedPayment.orderId}</title>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9f9f9; }
                .receipt { max-width: 800px; margin: 0 auto; padding: 30px; background-color: white; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
                .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 1px solid #eee; }
                .logo { font-size: 28px; font-weight: bold; margin-bottom: 10px; color: #FF385C; }
                .title { font-size: 20px; margin-bottom: 5px; }
                .receipt-id { color: #666; font-size: 16px; }
                .details-container { display: flex; justify-content: space-between; margin-bottom: 30px; }
                .detail-box { padding: 15px; background-color: #f9f9f9; border-radius: 5px; flex: 1; margin: 0 10px; }
                .detail-box:first-child { margin-left: 0; }
                .detail-box:last-child { margin-right: 0; }
                .detail-title { font-weight: bold; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px solid #eee; }
                .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                .items-table th, .items-table td { padding: 12px 15px; text-align: left; border-bottom: 1px solid #eee; }
                .items-table th { background-color: #f9f9f9; font-weight: bold; }
                .item-total { text-align: right; }
                .summary-box { margin-left: auto; width: 300px; background-color: #f9f9f9; padding: 15px; border-radius: 5px; }
                .summary-row { display: flex; justify-content: space-between; padding: 8px 0; }
                .summary-row.total { font-weight: bold; border-top: 1px solid #ddd; padding-top: 12px; margin-top: 5px; font-size: 18px; }
                .footer { text-align: center; margin-top: 40px; font-size: 14px; color: #777; padding-top: 20px; border-top: 1px solid #eee; }
                .transaction-info { background-color: #f0f9ff; padding: 10px; border-radius: 5px; margin-top: 15px; border-left: 3px solid #0ea5e9; }
                @media print {
                  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                  .receipt { box-shadow: none; }
                  button { display: none; }
                }
              </style>
            </head>
            <body>
              <div class="receipt">
                ${receiptContent.innerHTML}
              </div>
              <script>
                window.onload = function() { window.print(); }
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    }
  };

  // Function to download receipt as PDF
  const downloadAsPDF = () => {
    if (!selectedPayment) return;
    toast.info("Using print dialog for PDF. Save as PDF from the print options.");
    printReceipt();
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
              <p className="text-sm text-gray-500">Total Sales (Successful)</p>
              <p className="text-lg font-bold">₹{paymentSummary.totalSuccessfulAmount.toFixed(2)}</p>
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
              onClick={fetchTransactions}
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
                                <img 
                                  src={payment.product.image} 
                                  alt={payment.product.name}
                                  className="w-10 h-10 object-cover rounded-md"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = "/placeholder.svg";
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
                                <DropdownMenuItem onClick={() => handleViewReceipt(payment)}>
                                  View Receipt
                                </DropdownMenuItem>
                                {payment.orderStatus === "Cancelled" && (
                                  <DropdownMenuItem onClick={() => processRefund(payment.id, payment.orderId)}>
                                    Process Refund
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handleViewTransactionDetails(payment)}>
                                  Transaction Details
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
      
      {/* Transaction Details Dialog */}
      <Dialog open={isTransactionDetailsOpen} onOpenChange={setIsTransactionDetailsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Transaction ID: {selectedPayment?.transactionId}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPayment && (
            <div className="space-y-4">
              {/* Transaction Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-sm text-gray-500 mb-2">Transaction Information</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-gray-500">Transaction ID</p>
                    <p className="font-mono text-sm">{selectedPayment.transactionId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Date</p>
                    <p className="text-sm">{formatDate(selectedPayment.date)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Payment Method</p>
                    <p className="text-sm">{selectedPayment.method}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Status</p>
                    <Badge className={selectedPayment.status === "Successful" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {selectedPayment.status}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Amount Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-sm text-gray-500 mb-2">Amount Details</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-gray-500">Product Price</p>
                    <p className="text-sm">₹{selectedPayment.product.price.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Quantity</p>
                    <p className="text-sm">{selectedPayment.product.quantity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Platform Fee</p>
                    <p className="text-sm">₹{selectedPayment.platformFee.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Your Earnings</p>
                    <p className="text-sm text-green-600">₹{selectedPayment.sellerAmount.toFixed(2)}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Total Amount</p>
                    <p className="text-lg font-bold">₹{selectedPayment.amount.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Product Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-sm text-gray-500 mb-2">Product Information</h3>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-md bg-gray-100 overflow-hidden">
                    <img src={selectedPayment.product.image || "/placeholder.svg"} alt={selectedPayment.product.name} className="h-full w-full object-cover" />
                  </div>
                  <div>
                    <p className="font-medium">{selectedPayment.product.name}</p>
                    <p className="text-xs text-gray-500">Order ID: {selectedPayment.orderId}</p>
                  </div>
                </div>
              </div>

              {/* Customer Information */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-sm text-gray-500 mb-2">Customer Information</h3>
                <p className="text-sm">{selectedPayment.customer.name}</p>
                <p className="text-xs text-gray-500">{selectedPayment.customer.email}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Receipt Dialog */}
      <Dialog open={isReceiptOpen} onOpenChange={setIsReceiptOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order Receipt</DialogTitle>
            {selectedPayment && (
              <div className="flex gap-2 mt-4">
                <Button variant="outline" size="sm" onClick={printReceipt}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print Receipt
                </Button>
                <Button variant="outline" size="sm" onClick={downloadAsPDF}>
                  <Download className="h-4 w-4 mr-2" />
                  Download as PDF
                </Button>
              </div>
            )}
          </DialogHeader>
          
          {selectedPayment && (
            <div id="receipt-content" className="bg-white p-6 border rounded-md">
              <div className="header text-center mb-6">
                <div className="text-2xl font-bold text-joy-red mb-2">Your Store</div>
                <h1 className="text-xl font-semibold">Order Receipt</h1>
                <p className="text-gray-500">Order #{selectedPayment.orderId}</p>
                <p className="text-gray-400 text-sm">Date: {formatDate(selectedPayment.date)}</p>
              </div>
              
              <div className="flex justify-between mb-6 flex-col md:flex-row gap-4">
                <div className="bg-gray-50 p-4 rounded-md flex-1">
                  <h2 className="font-semibold mb-2 pb-2 border-b">Order Details</h2>
                  <p><strong>Date:</strong> {formatDate(selectedPayment.date)}</p>
                  <p><strong>Status:</strong> {selectedPayment.orderStatus}</p>
                  <p><strong>Payment Method:</strong> {selectedPayment.method}</p>
                  <p><strong>Payment Status:</strong> {selectedPayment.status}</p>
                  
                  {/* Transaction information */}
                  <div className="mt-3 bg-blue-50 p-2 rounded border-l-2 border-blue-500">
                    <p><strong>Transaction ID:</strong> {selectedPayment.transactionId}</p>
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-md flex-1">
                  <h2 className="font-semibold mb-2 pb-2 border-b">Customer Information</h2>
                  <p><strong>Name:</strong> {selectedPayment.customer.name}</p>
                  <p><strong>Email:</strong> {selectedPayment.customer.email}</p>
                </div>
              </div>
              
              <div className="mb-6">
                <h2 className="font-semibold mb-3 pb-2 border-b">Product Details</h2>
                <div className="bg-gray-50 rounded-md overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-100">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      <tr>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 flex-shrink-0 mr-3">
                              <img className="h-10 w-10 rounded-full object-cover" src={selectedPayment.product.image || "/placeholder.svg"} alt={selectedPayment.product.name} />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">{selectedPayment.product.name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{selectedPayment.product.price.toFixed(2)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{selectedPayment.product.quantity}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">₹{(selectedPayment.product.price * selectedPayment.product.quantity).toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-md mb-6">
                <h2 className="font-semibold mb-3 pb-2 border-b">Payment Summary</h2>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span>₹{(selectedPayment.product.price * selectedPayment.product.quantity).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Platform Fee:</span>
                    <span>₹{selectedPayment.platformFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
                    <span className="font-semibold">Total:</span>
                    <span className="font-semibold">₹{selectedPayment.amount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              
              <div className="text-center text-gray-500 text-sm">
                <p>Thank you for your business!</p>
                <p className="mt-1">This is a computer-generated receipt and does not require a signature.</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      <Footer />
    </>
  );
};

export default AdminPayments; 