import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, Download } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AccountSidebar from '@/components/AccountSidebar';
import { Loader } from '@/components/ui/loader';

interface Transaction {
  _id: string;
  paymentId: string;
  paymentOrderId: string;
  amount: number;
  status: string;
  createdAt: string;
  order: {
    _id: string;
    status: string;
    orderItems: Array<{
      name: string;
      quantity: number;
    }>;
  };
}

const TransactionHistory = () => {
  const { isLoggedIn, user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTransactionHistory = async () => {
      if (!isLoggedIn) {
        setLoading(false);
        return;
      }

      try {
        const api = axios.create({
          baseURL: '/api',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        // Add auth token to request
        const userInfo = localStorage.getItem('userInfo');
        if (userInfo) {
          const parsedUserInfo = JSON.parse(userInfo);
          if (parsedUserInfo.accessToken) {
            api.defaults.headers.common['Authorization'] = `Bearer ${parsedUserInfo.accessToken}`;
          }
        }

        const response = await api.get('/transactions/my-transactions');
        setTransactions(response.data);
        setLoading(false);
      } catch (err: any) {
        console.error('Error fetching transaction history:', err);
        setError(err.response?.data?.message || 'Failed to load transaction history');
        setLoading(false);
      }
    };

    fetchTransactionHistory();
  }, [isLoggedIn]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'MMM dd, yyyy h:mm a');
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <div className="flex-grow container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="w-full md:w-1/4">
            <AccountSidebar />
          </div>
          
          <div className="w-full md:w-3/4">
            <Card>
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
              </CardHeader>
              
              <CardContent>
                {loading ? (
                  <div className="flex justify-center p-8">
                    <Loader />
                  </div>
                ) : error ? (
                  <div className="text-center p-8 text-red-600">
                    {error}
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="text-center p-8 text-gray-500">
                    You don't have any transactions yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Transaction ID</TableHead>
                          <TableHead>Order</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {transactions.map((transaction) => (
                          <TableRow key={transaction._id}>
                            <TableCell>
                              {formatDate(transaction.createdAt)}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {transaction.paymentId.substring(0, 12)}...
                            </TableCell>
                            <TableCell>
                              <Link 
                                to={`/account/track-order?id=${transaction.order?._id}`}
                                className="flex items-center hover:underline"
                              >
                                Order #{transaction.order?._id.substring(0, 8)}
                                <ExternalLink className="w-3 h-3 ml-1" />
                              </Link>
                            </TableCell>
                            <TableCell className="font-medium">
                              ₹{transaction.amount.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusBadgeColor(transaction.status)}>
                                {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" asChild>
                                <Link to={`/account/transactions/${transaction._id}`}>
                                  View Details
                                </Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default TransactionHistory; 