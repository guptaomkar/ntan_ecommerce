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
      isCashOnDelivery: isCashOnDelivery,
      // Add seller information (admin who owns the product)
      seller: transaction.seller || { name: "Unknown Seller" }
    };
  });
};

const CompanyPayments = () => {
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
  const [approvedAdmins, setApprovedAdmins] = useState([]);
  
  // Fetch all transactions from all admins
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log("Fetching all transactions for company dashboard...");
      
      // Get all approved admins
      const adminsResponse = await apiServices.userAPI.getUsers();
      const admins = adminsResponse.data.filter(user => 
        user.isAdmin === false && user.isCompany === true
      );
      setApprovedAdmins(admins);
      
      // Initialize an array to hold all transactions
      let allTransactions = [];
      
      // Fetch transactions for each admin
      for (const admin of admins) {
        try {
          console.log(`Fetching transactions for admin: ${admin.name} (${admin._id})`);
          const response = await apiServices.transactionAPI.getSellerTransactions(admin._id);
          
          if (response.data && response.data.length > 0) {
            // Add seller info to each transaction
            const transactionsWithSeller = response.data.map(transaction => ({
              ...transaction,
              seller: {
                _id: admin._id,
                name: admin.name,
                email: admin.email
              }
            }));
            
            allTransactions = [...allTransactions, ...transactionsWithSeller];
          }
        } catch (adminErr) {
          console.error(`Error fetching transactions for admin ${admin._id}:`, adminErr);
          // Continue with other admins even if one fails
        }
      }
      
      console.log(`Retrieved ${allTransactions.length} total transactions across all admins`);
      
      // Format the transaction data
      const formattedTransactions = formatTransactionData(allTransactions);
      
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
        payment.transactionId.toLowerCase().includes(searchLower) ||
        (payment.seller?.name && payment.seller.name.toLowerCase().includes(searchLower))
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

    return (    <>      <Navbar />      <div className="container mx-auto px-4 py-8">        <RoleIndicator requiredRole="admin" />                <div className="flex items-center justify-between mb-6">          <div className="flex items-center gap-2">            <Link to="/company">              <Button variant="outline" size="sm">                <ArrowLeft className="h-4 w-4 mr-2" />                Back to Dashboard              </Button>            </Link>            <h1 className="text-2xl font-bold">All Payments</h1>          </div>                    <div className="flex items-center gap-4">            <div className="text-right">              <p className="text-sm text-gray-500">Total Transactions</p>              <p className="text-lg font-bold">{paymentSummary.total.count}</p>            </div>            <div className="text-right">              <p className="text-sm text-gray-500">Total Revenue</p>              <p className="text-lg font-bold">${paymentSummary.totalSuccessfulAmount.toFixed(2)}</p>            </div>            <Button variant="outline" size="sm" onClick={handleExportPayments}>              <Download className="h-4 w-4 mr-2" />              Export            </Button>          </div>        </div>
        
        {/* Payment Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Successful Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
                  <span className="text-2xl font-bold">{paymentSummary.successful.count}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-500">Amount</span>
                  <p className="font-semibold">${paymentSummary.successful.amount.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Pending Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-yellow-500" />
                  <span className="text-2xl font-bold">{paymentSummary.pending.count}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-500">Amount</span>
                  <p className="font-semibold">${paymentSummary.pending.amount.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Failed Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <XCircle className="h-5 w-5 mr-2 text-red-500" />
                  <span className="text-2xl font-bold">{paymentSummary.failed.count}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-500">Amount</span>
                  <p className="font-semibold">${paymentSummary.failed.amount.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Refunded Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <CreditCard className="h-5 w-5 mr-2 text-blue-500" />
                  <span className="text-2xl font-bold">{paymentSummary.refunded.count}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm text-gray-500">Amount</span>
                  <p className="font-semibold">${paymentSummary.refunded.amount.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Platform Revenue Summary */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Platform Revenue Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Total Platform Fees</span>
                  <span className="text-2xl font-bold">${paymentSummary.platformFees.toFixed(2)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Total Seller Earnings</span>
                  <span className="text-2xl font-bold">${paymentSummary.sellerEarnings.toFixed(2)}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Successful Transactions</span>
                  <span className="text-2xl font-bold">{paymentSummary.successful.count}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="w-full md:w-1/3">
            <Input
              placeholder="Search by order ID, customer, product..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
        </div>
        
        {/* Payment Tabs and Table */}
        <Tabs defaultValue="all" value={currentTab} onValueChange={setCurrentTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All Payments</TabsTrigger>
            <TabsTrigger value="successful">Successful</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="failed">Failed</TabsTrigger>
            <TabsTrigger value="refunded">Refund Requests</TabsTrigger>
          </TabsList>
          
          {/* Loading and Error States */}
          {loading && (
            <div className="flex justify-center items-center py-10">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          )}
          
          {error && (
            <div className="bg-red-50 text-red-800 p-4 rounded-md mb-4">
              {error}
            </div>
          )}
          
          {!loading && !error && (
            <TabsContent value={currentTab} className="space-y-4">
              {filteredPayments.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-500">No payment records found.</p>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Seller</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPayments.map((payment, index) => (
                        <TableRow key={`payment-row-${index}-${payment.id}`}>
                          <TableCell className="font-medium">{payment.orderId}</TableCell>
                          <TableCell>{payment.seller?.name || 'Unknown'}</TableCell>
                          <TableCell>{payment.customer.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {payment.product.image && (
                                <img 
                                  src={payment.product.image}
                                  alt={payment.product.name}
                                  className="h-8 w-8 rounded-full object-cover"
                                />
                              )}
                              <span>{payment.product.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>{formatDate(payment.date)}</TableCell>
                          <TableCell>${payment.amount.toFixed(2)}</TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-semibold">{payment.method}</span>
                              {payment.cardDetails && (
                                <span className="text-xs text-gray-500">{payment.cardDetails}</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getPaymentStatusClass(payment.status)}>
                              <div className="flex items-center gap-1">
                                {getPaymentStatusIcon(payment.status)}
                                {payment.status}
                              </div>
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <span className="sr-only">Open menu</span>
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                  >
                                    <circle cx="12" cy="12" r="1" />
                                    <circle cx="19" cy="12" r="1" />
                                    <circle cx="5" cy="12" r="1" />
                                  </svg>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleViewTransactionDetails(payment)}>
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleViewReceipt(payment)}>
                                  View Receipt
                                </DropdownMenuItem>
                                {payment.status === 'Successful' && (
                                  <DropdownMenuItem onClick={() => processRefund(payment.id, payment.orderId)}>
                                    Process Refund
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
        
                {/* Transaction Details Dialog */}        <Dialog open={isTransactionDetailsOpen} onOpenChange={setIsTransactionDetailsOpen}>          <DialogContent className="max-w-3xl">            <DialogHeader>              <DialogTitle>Transaction Details</DialogTitle>            </DialogHeader>            {selectedPayment && (              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">                <div>                  <h3 className="text-lg font-bold mb-2">Order Information</h3>                  <div className="space-y-2">                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Order ID:</span>                      <span className="font-medium">{selectedPayment.orderId}</span>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Transaction ID:</span>                      <span className="font-medium">{selectedPayment.transactionId}</span>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Payment Status:</span>                      <Badge className={getPaymentStatusClass(selectedPayment.status)}>                        <div className="flex items-center gap-1">                          {getPaymentStatusIcon(selectedPayment.status)}                          {selectedPayment.status}                        </div>                      </Badge>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Order Status:</span>                      <span className="font-medium">{selectedPayment.orderStatus}</span>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Date:</span>                      <span className="font-medium">{formatDate(selectedPayment.date)}</span>                    </div>                  </div>                </div>                                <div>                  <h3 className="text-lg font-bold mb-2">Payment Details</h3>                  <div className="space-y-2">                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Payment Method:</span>                      <span className="font-medium">{selectedPayment.method}</span>                    </div>                    {selectedPayment.cardDetails && (                      <div className="flex justify-between border-b pb-2">                        <span className="text-gray-500">Card Details:</span>                        <span className="font-medium">{selectedPayment.cardDetails}</span>                      </div>                    )}                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Total Amount:</span>                      <span className="font-bold">${selectedPayment.amount.toFixed(2)}</span>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Platform Fee:</span>                      <span className="font-medium">${selectedPayment.platformFee?.toFixed(2) || '0.00'}</span>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Seller Earnings:</span>                      <span className="font-medium">${selectedPayment.sellerAmount?.toFixed(2) || '0.00'}</span>                    </div>                  </div>                </div>                                <div className="col-span-1 md:col-span-2">                  <h3 className="text-lg font-bold mb-2">Seller Information</h3>                  <div className="space-y-2">                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Seller Name:</span>                      <span className="font-medium">{selectedPayment.seller?.name || 'Unknown'}</span>                    </div>                    <div className="flex justify-between border-b pb-2">                      <span className="text-gray-500">Seller Email:</span>                      <span className="font-medium">{selectedPayment.seller?.email || 'Unknown'}</span>                    </div>                  </div>                </div>                                <div className="col-span-1 md:col-span-2">                  <h3 className="text-lg font-bold mb-2">Product Information</h3>                  <div className="flex items-start gap-4">                    {selectedPayment.product.image && (                      <img                         src={selectedPayment.product.image}                         alt={selectedPayment.product.name}                        className="h-20 w-20 object-cover rounded-md"                      />                    )}                    <div className="flex-1 space-y-2">                      <div className="flex justify-between border-b pb-2">                        <span className="text-gray-500">Product Name:</span>                        <span className="font-medium">{selectedPayment.product.name}</span>                      </div>                      <div className="flex justify-between border-b pb-2">                        <span className="text-gray-500">Price:</span>                        <span className="font-medium">${selectedPayment.product.price.toFixed(2)}</span>                      </div>                      <div className="flex justify-between border-b pb-2">                        <span className="text-gray-500">Quantity:</span>                        <span className="font-medium">{selectedPayment.product.quantity}</span>                      </div>                    </div>                  </div>                </div>                                {selectedPayment.status === 'Successful' && (                  <div className="col-span-1 md:col-span-2">                    <Button onClick={() => processRefund(selectedPayment.id, selectedPayment.orderId)} variant="destructive">                      Process Refund                    </Button>                  </div>                )}              </div>            )}          </DialogContent>        </Dialog>                {/* Receipt Dialog */}        <Dialog open={isReceiptOpen} onOpenChange={setIsReceiptOpen}>          <DialogContent className="max-w-3xl">            <DialogHeader>              <DialogTitle>Receipt</DialogTitle>              <div className="flex justify-end space-x-2 mt-2">                <Button variant="outline" size="sm" onClick={printReceipt}>                  <Printer className="h-4 w-4 mr-2" />                  Print                </Button>                <Button variant="outline" size="sm" onClick={downloadAsPDF}>                  <Download className="h-4 w-4 mr-2" />                  Save as PDF                </Button>              </div>            </DialogHeader>            {selectedPayment && (              <div id="receipt-content" className="p-4">                <div className="header">                  <div className="logo">Your E-Commerce Store</div>                  <div className="title">Payment Receipt</div>                  <div className="receipt-id">Receipt ID: {selectedPayment.transactionId}</div>                  <div className="date">{formatDate(selectedPayment.date)}</div>                </div>                                <div className="details-container">                  <div className="detail-box">                    <div className="detail-title">Customer</div>                    <div>{selectedPayment.customer.name}</div>                    <div>{selectedPayment.customer.email}</div>                  </div>                                    <div className="detail-box">                    <div className="detail-title">Seller</div>                    <div>{selectedPayment.seller?.name || 'Unknown'}</div>                    <div>{selectedPayment.seller?.email || 'Unknown'}</div>                  </div>                                    <div className="detail-box">                    <div className="detail-title">Order</div>                    <div>Order ID: {selectedPayment.orderId}</div>                    <div>Status: {selectedPayment.orderStatus}</div>                  </div>                </div>                                <table className="items-table">                  <thead>                    <tr>                      <th>Product</th>                      <th>Price</th>                      <th>Quantity</th>                      <th className="item-total">Total</th>                    </tr>                  </thead>                  <tbody>                    <tr>                      <td>                        <div className="flex items-center gap-2">                          {selectedPayment.product.image && (                            <img                               src={selectedPayment.product.image}                               alt={selectedPayment.product.name}                              className="h-10 w-10 object-cover rounded-md"                            />                          )}                          <span>{selectedPayment.product.name}</span>                        </div>                      </td>                      <td>${selectedPayment.product.price.toFixed(2)}</td>                      <td>{selectedPayment.product.quantity}</td>                      <td className="item-total">${(selectedPayment.product.price * selectedPayment.product.quantity).toFixed(2)}</td>                    </tr>                  </tbody>                </table>                                <div className="summary-box">                  <div className="summary-row">                    <span>Subtotal</span>                    <span>${(selectedPayment.amount - (selectedPayment.amount * 0.18)).toFixed(2)}</span>                  </div>                  <div className="summary-row">                    <span>Tax (18%)</span>                    <span>${(selectedPayment.amount * 0.18).toFixed(2)}</span>                  </div>                  <div className="summary-row total">                    <span>Total</span>                    <span>${selectedPayment.amount.toFixed(2)}</span>                  </div>                </div>                                <div className="transaction-info">                  <div><strong>Payment Method:</strong> {selectedPayment.method}</div>                  {selectedPayment.cardDetails && (                    <div><strong>Payment Details:</strong> {selectedPayment.cardDetails}</div>                  )}                  <div><strong>Transaction ID:</strong> {selectedPayment.transactionId}</div>                  <div><strong>Status:</strong> {selectedPayment.status}</div>                </div>                                <div className="footer">                  <p>Thank you for your business!</p>                  <p>If you have any questions, contact support@your-ecommerce.com</p>                </div>              </div>            )}          </DialogContent>        </Dialog>      </div>      <Footer />
    </>
  );
};

export default CompanyPayments; 