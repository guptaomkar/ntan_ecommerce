import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CartProvider } from "./hooks/use-cart";
import { CategoryProvider } from "./contexts/CategoryContext";
import { WishlistProvider } from "./hooks/use-wishlist";
import { NotificationsProvider } from "./hooks/use-notifications";
import { AuthProvider } from "./contexts/AuthContext";
import { PaymentProvider } from "./contexts/PaymentContext";
import { useAuth } from "./contexts/AuthContext";
import { AdminRoute, UserRoute, ProtectedRoute, CompanyRoute, AdminPendingRoute } from "./components/ProtectedRoutes";
import Index from "./pages/Index";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import NotFound from "./pages/NotFound";
import CategoryPage from "./pages/CategoryPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAddProduct from "./pages/AdminAddProduct";
import AdminProducts from "./pages/AdminProducts";
import AdminOrders from "./pages/AdminOrders";
import AdminPayments from "./pages/AdminPayments";
import CompanyDashboard from "./pages/CompanyDashboard";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import SearchResults from "./pages/SearchResults";
import AdminEditProduct from "./pages/AdminEditProduct";
import UserDashboard from "./pages/UserDashboard";
import TrackOrder from "./pages/account/TrackOrder";
import HelpCenter from "./pages/account/HelpCenter";
import Wishlist from "./pages/account/Wishlist";
import ProfileInfo from "./pages/account/ProfileInfo";
import Addresses from "./pages/account/Addresses";
import PanCard from "./pages/account/PanCard";
import Notifications from "./pages/account/Notifications";
import WriteReview from "./pages/account/WriteReview";
import TransactionHistory from "./pages/account/TransactionHistory";
import AdminPendingPage from "./pages/AdminPendingPage";
import Checkout from "./pages/Checkout";
import { useState, useEffect } from "react";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <NotificationsProvider>
            <CategoryProvider>
              <PaymentProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <Routes>
                      {/* Public routes (accessible to non-logged in users) */}
                      <Route path="/login" element={<LoginRedirect />} />
                      <Route path="/signup" element={<SignupRedirect />} />
                      
                      {/* Conditional routes - accessible only to non-admin and non-company users */}
                      <Route path="/" element={<UserTypeRedirect fallback={<Index />} />} />
                      <Route path="/product/:id" element={<UserTypeRedirect fallback={<ProductDetail />} />} />
                      <Route path="/category/:categoryId" element={<UserTypeRedirect fallback={<CategoryPage />} />} />
                      <Route path="/search" element={<UserTypeRedirect fallback={<SearchResults />} />} />
                      
                      {/* Admin pending route - only for users with pending admin requests */}
                      <Route element={<AdminPendingRoute />}>
                        <Route path="/admin-pending" element={<AdminPendingPage />} />
                      </Route>
                      
                      {/* Admin-only routes */}
                      <Route element={<AdminRoute />}>
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/admin/products" element={<AdminProducts />} />
                        <Route path="/admin/add-product" element={<AdminAddProduct />} />
                        <Route path="/admin/edit-product/:id" element={<AdminEditProduct />} />
                        <Route path="/admin/orders" element={<AdminOrders />} />
                        <Route path="/admin/payments" element={<AdminPayments />} />
                        <Route path="/admin/profile" element={<ProfileInfo />} />
                      </Route>
                      
                      {/* Company-only routes */}
                      <Route element={<CompanyRoute />}>
                        <Route path="/company" element={<CompanyDashboard />} />
                        <Route path="/company/profile" element={<ProfileInfo />} />
                      </Route>

                      {/* User-only routes (regular users, not admins or company) */}
                      <Route element={<UserRoute />}>
                        <Route path="/cart" element={<Cart />} />
                        <Route path="/checkout" element={<Checkout />} />
                        <Route path="/account" element={<UserDashboard />} />
                        <Route path="/account/wishlist" element={<Wishlist />} />
                        <Route path="/account/profile" element={<ProfileInfo />} />
                        <Route path="/account/addresses" element={<Addresses />} />
                        <Route path="/account/pan" element={<PanCard />} />
                        <Route path="/account/notifications" element={<Notifications />} />
                        <Route path="/account/reviews" element={<WriteReview />} />
                        <Route path="/account/track-order" element={<TrackOrder />} />
                        <Route path="/account/transactions" element={<TransactionHistory />} />
                        <Route path="/help" element={<HelpCenter />} />
                      </Route>
                      
                      {/* Catch-all route */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </BrowserRouter>
              </PaymentProvider>
            </CategoryProvider>
          </NotificationsProvider>
        </WishlistProvider>
      </CartProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

// Component to redirect users based on their type when trying to access public pages
const UserTypeRedirect = ({ fallback }: { fallback: JSX.Element }) => {
  const { isLoggedIn, isAdminUser, isCompanyUser, hasPendingAdminRequest, checkAdminRequestStatus } = useAuth();
  const [isChecking, setIsChecking] = useState(true);
  
  useEffect(() => {
    const checkStatus = async () => {
      if (isLoggedIn) {
        try {
          await checkAdminRequestStatus();
        } catch (err) {
          console.error('Error checking admin request status:', err);
        }
      }
      setIsChecking(false);
    };
    
    checkStatus();
  }, [isLoggedIn, checkAdminRequestStatus]);
  
  if (isChecking) {
    // Show nothing while checking (or add a loading spinner)
    return null;
  }
  
  // Direct check for company owner email
  const userEmail = localStorage.getItem('userEmail');
  
  if (isLoggedIn) {
    // Check for pending admin request first
    if (hasPendingAdminRequest) {
      return <Navigate to="/admin-pending" />;
    }
    
    // Then check for special user types
    if (userEmail === 'owner@company.com') {
      return <Navigate to="/company" />;
    }
    if (isAdminUser()) {
      return <Navigate to="/admin" />;
    }
    if (isCompanyUser()) {
      return <Navigate to="/company" />;
    }
  }
  
  return fallback;
};

// Component to redirect logged in users away from login page
const LoginRedirect = () => {
  const { isLoggedIn, isAdminUser, isCompanyUser, hasPendingAdminRequest, checkAdminRequestStatus } = useAuth();
  const [isChecking, setIsChecking] = useState(true);
  
  useEffect(() => {
    const checkStatus = async () => {
      if (isLoggedIn) {
        try {
          await checkAdminRequestStatus();
        } catch (err) {
          console.error('Error checking admin request status on login redirect:', err);
        }
      }
      setIsChecking(false);
    };
    
    checkStatus();
  }, [isLoggedIn, checkAdminRequestStatus]);
  
  if (isChecking) {
    // Show nothing while checking
    return null;
  }
  
  // Direct check for company owner email
  const userEmail = localStorage.getItem('userEmail');
  
  if (isLoggedIn) {
    // Check for pending admin request first
    if (hasPendingAdminRequest) {
      return <Navigate to="/admin-pending" replace />;
    }
    
    // Then check for special user types
    if (userEmail === 'owner@company.com') {
      return <Navigate to="/company" replace />;
    }
    if (isAdminUser()) {
      return <Navigate to="/admin" replace />;
    }
    if (isCompanyUser()) {
      return <Navigate to="/company" replace />;
    }
    return <Navigate to="/" replace />;
  }
  
  return <Login />;
};

// Component to redirect logged in users away from signup page
const SignupRedirect = () => {
  const { isLoggedIn, isAdminUser, isCompanyUser, hasPendingAdminRequest, checkAdminRequestStatus } = useAuth();
  const [isChecking, setIsChecking] = useState(true);
  
  useEffect(() => {
    const checkStatus = async () => {
      if (isLoggedIn) {
        try {
          await checkAdminRequestStatus();
        } catch (err) {
          console.error('Error checking admin request status on signup redirect:', err);
        }
      }
      setIsChecking(false);
    };
    
    checkStatus();
  }, [isLoggedIn, checkAdminRequestStatus]);
  
  if (isChecking) {
    // Show nothing while checking
    return null;
  }
  
  // Direct check for company owner email
  const userEmail = localStorage.getItem('userEmail');
  
  if (isLoggedIn) {
    // Check for pending admin request first
    if (hasPendingAdminRequest) {
      return <Navigate to="/admin-pending" replace />;
    }
    
    // Then check for special user types
    if (userEmail === 'owner@company.com') {
      return <Navigate to="/company" replace />;
    }
    if (isAdminUser()) {
      return <Navigate to="/admin" replace />;
    }
    if (isCompanyUser()) {
      return <Navigate to="/company" replace />;
    }
    return <Navigate to="/" replace />;
  }
  
  return <Signup />;
};

export default App;
