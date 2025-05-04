import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, Clock, Home } from "lucide-react";
import axios from 'axios';

// Create a simple inline implementation of the required API methods
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Simple inline implementation of adminRequestAPI
const adminRequestAPI = {
  getMyRequests: () => 
    api.get('/admin-requests/my-requests'),
};

const AdminPendingPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [request, setRequest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAdminRequest = async () => {
      try {
        // Include authorization token in the request
        const response = await api.get('/admin-requests/my-requests', {
          headers: {
            'Authorization': `Bearer ${user?.accessToken}`
          }
        });
        if (response.data && response.data.length > 0) {
          // Get the most recent pending request
          const pendingRequest = response.data.find(req => req.status === 'pending');
          setRequest(pendingRequest || null);
        }
      } catch (err) {
        console.error("Error fetching admin request:", err);
        setError("Failed to load your application status. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchAdminRequest();
  }, [user]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* Status notification banner */}
      <div className="bg-amber-500 text-white py-3 px-4">
        <div className="container mx-auto flex items-center justify-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          <p className="text-sm font-medium">Your seller application is currently under review. Limited functionality is available until approved.</p>
        </div>
      </div>
      
      <main className="flex-grow py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <Card className="shadow-lg border-t-4 border-joy-red">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <AlertCircle size={28} className="text-joy-red" />
                <CardTitle className="text-2xl font-bold">Admin Application Status</CardTitle>
              </div>
              <CardDescription className="text-base mt-1">
                Your application is currently under review
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              {loading ? (
                <p className="text-center py-6">Loading your application status...</p>
              ) : error ? (
                <div className="bg-red-50 p-4 rounded-md mb-6">
                  <p className="text-red-700">{error}</p>
                </div>
              ) : request ? (
                <div className="space-y-6">
                  <div className="bg-blue-50 p-4 rounded-md">
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="h-5 w-5 text-blue-700" />
                      <h3 className="font-semibold text-blue-900">Application Details</h3>
                    </div>
                    <div className="space-y-2 pl-7">
                      <p><span className="font-medium">Submitted on:</span> {formatDate(request.createdAt)}</p>
                      <p><span className="font-medium">Company Name:</span> {request.name}</p>
                      <p><span className="font-medium">Email:</span> {request.email}</p>
                      <p><span className="font-medium">Status:</span> <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-sm font-medium">Under Review</span></p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold mb-3">What happens next?</h3>
                    <ul className="list-disc pl-5 space-y-2">
                      <li>Our team is reviewing your application carefully.</li>
                      <li>You'll receive an email notification once a decision has been made.</li>
                      <li>If approved, you'll have immediate access to the admin dashboard.</li>
                      <li>This process typically takes 1-2 business days.</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="mb-4">You don't have any pending admin applications.</p>
                  <Button onClick={() => navigate("/account/profile")}>Go to Profile</Button>
                </div>
              )}
              
              <div className="mt-8 pt-4 border-t flex flex-col sm:flex-row gap-3 justify-center">
                <Button 
                  variant="outline" 
                  className="flex items-center gap-2"
                  onClick={() => navigate("/")}
                >
                  <Home size={16} />
                  Return to Homepage
                </Button>
                <Button 
                  variant="ghost" 
                  className="text-gray-600"
                  onClick={() => logout()}
                >
                  Logout
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AdminPendingPage; 