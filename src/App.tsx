import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "./hooks/use-cart";
import { CategoryProvider } from "./contexts/CategoryContext";
import { WishlistProvider } from "./hooks/use-wishlist";
import { NotificationsProvider } from "./hooks/use-notifications";
import Index from "./pages/Index";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import NotFound from "./pages/NotFound";
import CategoryPage from "./pages/CategoryPage";
import AdminCategories from "./pages/AdminCategories";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAddProduct from "./pages/AdminAddProduct";
import AdminProducts from "./pages/AdminProducts";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <WishlistProvider>
          <NotificationsProvider>
            <CategoryProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/category/:categoryId" element={<CategoryPage />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/categories" element={<AdminCategories />} />
                  <Route path="/admin/products" element={<AdminProducts />} />
                  <Route path="/admin/add-product" element={<AdminAddProduct />} />
                  <Route path="/admin/edit-product/:id" element={<AdminEditProduct />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/search" element={<SearchResults />} />
                  <Route path="/account" element={<UserDashboard />} />
                  <Route path="/account/wishlist" element={<Wishlist />} />
                  <Route path="/account/profile" element={<ProfileInfo />} />
                  <Route path="/account/addresses" element={<Addresses />} />
                  <Route path="/account/pan" element={<PanCard />} />
                  <Route path="/account/notifications" element={<Notifications />} />
                  <Route path="/account/reviews" element={<WriteReview />} />
                  <Route path="/track-order" element={<TrackOrder />} />
                  <Route path="/help" element={<HelpCenter />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </CategoryProvider>
          </NotificationsProvider>
        </WishlistProvider>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
