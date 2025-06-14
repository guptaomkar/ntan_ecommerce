import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Search, User, Bell, Store, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/use-notifications";
import SellerApplicationModal from "@/components/SellerApplicationModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import logo_ntan from "./logo_ntan.png"


const Navbar = () => {
  const { user, isLoggedIn, isAdminUser, logout, hasPendingAdminRequest } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const isMobile = useIsMobile();
  const { totalItems } = useCart();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const getAllProducts = () => {
    const productsDataString = localStorage.getItem("productsData");
    
    let adminProducts = [];
    try {
      if (productsDataString) {
        const parsedProducts = JSON.parse(productsDataString);
        if (Array.isArray(parsedProducts) && parsedProducts.length > 0) {
          adminProducts = parsedProducts;
          return adminProducts;
        }
      }
    } catch (error) {
      console.error("Error parsing admin products:", error);
    }
    
    return [];
  };

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    const allProducts = getAllProducts();
    const searchTermLower = searchTerm.toLowerCase();
    
    const filtered = allProducts.filter(product => {
      const nameMatch = product.name?.toLowerCase().includes(searchTermLower) || false;
      const categoryMatch = product.category?.toLowerCase().includes(searchTermLower) || false;
      const brandMatch = product.brand?.toLowerCase().includes(searchTermLower) || false;
      
      // Check for matches in specs/details
      let specsMatch = false;
      
      // Check description
      if (product.description && product.description.toLowerCase().includes(searchTermLower)) {
        specsMatch = true;
      }
      
      // Check specs field if it exists
      if (product.specs && typeof product.specs === 'object') {
        // Loop through all spec values
        specsMatch = Object.values(product.specs).some(spec => 
          spec && typeof spec === 'string' && spec.toLowerCase().includes(searchTermLower)
        );
      }
      
      // Check features array if it exists
      if (Array.isArray(product.features)) {
        const featuresMatch = product.features.some(feature => 
          feature && typeof feature === 'string' && feature.toLowerCase().includes(searchTermLower)
        );
        if (featuresMatch) specsMatch = true;
      }
      
      // If didn't find a match but search has multiple words, try matching individual words
      if (!nameMatch && !categoryMatch && !brandMatch && !specsMatch && searchTermLower.includes(' ')) {
        const searchWords = searchTermLower.split(' ').filter(word => word.length > 0);
        
        return searchWords.some(word => {
          const wordNameMatch = product.name?.toLowerCase().includes(word) || false;
          const wordCategoryMatch = product.category?.toLowerCase().includes(word) || false;
          const wordBrandMatch = product.brand?.toLowerCase().includes(word) || false;
          
          // Check description
          let wordSpecsMatch = false;
          if (product.description && product.description.toLowerCase().includes(word)) {
            wordSpecsMatch = true;
          }
          
          // Check specs
          if (product.specs && typeof product.specs === 'object') {
            const specValues = Object.values(product.specs);
            for (const spec of specValues) {
              if (spec && typeof spec === 'string' && spec.toLowerCase().includes(word)) {
                wordSpecsMatch = true;
                break;
              }
            }
          }
          
          // Check features
          if (Array.isArray(product.features)) {
            for (const feature of product.features) {
              if (feature && typeof feature === 'string' && feature.toLowerCase().includes(word)) {
                wordSpecsMatch = true;
                break;
              }
            }
          }
          
          return wordNameMatch || wordCategoryMatch || wordBrandMatch || wordSpecsMatch;
        });
      }
      
      return nameMatch || categoryMatch || brandMatch || specsMatch;
    });
    
    setSearchResults(filtered.slice(0, 5));
    // Show results as soon as we have matches
    if (filtered.length > 0) {
      setShowResults(true);
    }
  }, [searchTerm]);

  // We'll keep the handleClickOutside functionality to close the dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.search-container')) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Modify the handleSearchFocus function to always show results if there are any
  const handleSearchFocus = () => {
    if (searchResults.length > 0) {
      setShowResults(true);
    }
  };

  const handleProductClick = (productId: number) => {
    setShowResults(false);
    setSearchTerm("");
    navigate(`/product/${productId}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (searchTerm.trim()) {
      setShowResults(false);
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      setShowResults(false);
      navigate(`/search`);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo - redirects to /admin for admins, / for regular users */}
          <Link to={isAdminUser() ? "/admin" : "/"} className="flex items-center xl:">
          {/* we have given absolute position to the logo so that it is always on the left side of the navbar */}
            {/* <img src={logo_ntan} alt="ntan" className="h-16 scale-125 xl:ml-48 xl:absolute" /> */}
            <img src={logo_ntan} alt="ntan" className="h-16 scale-125 xl:ml- xl:" />
            {/* <img src={logo_ntan} alt="ntan" className="h-16 scale-125" /> */}
          </Link>
          
          {/* Search Bar - hide for admin users and users with pending admin requests */}
          {!isAdminUser() && !hasPendingAdminRequest && (
          <div className="flex-1 mx-4 search-container relative xl:-ml">
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md mx-auto">
              <Input
                type="text"              placeholder="Search for products..."
              className="pl-9 focus:border-ntan-red focus:ring-ntan-red w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={handleSearchFocus}
              />
              <button type="submit" className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-joy-red">
                <Search className="h-4 w-4" />
              </button>
              
              {searchResults.length > 0 && showResults && (
                <div className="absolute z-50 mt-1 w-full bg-white rounded-md shadow-lg max-h-60 overflow-auto border border-gray-200 animate-in fade-in-50 duration-100">
                  <div className="py-1 px-2 border-b border-gray-100 bg-gray-50">
                    <p className="text-xs text-gray-500">Product Suggestions</p>
                  </div>
                  {searchResults.map(product => (
                    <Link 
                      to={`/product/${product.id}`} 
                      key={product.id} 
                      className="flex items-center p-2 hover:bg-gray-100 cursor-pointer transition-colors duration-150"
                      onClick={() => handleProductClick(product.id)}
                    >
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-10 h-10 object-cover rounded-md mr-3"
                      />
                      <div>
                        <p className="text-sm font-medium">{product.name}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-600">${product.price.toFixed(2)}</span>
                          {product.brand && (
                            <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded-full text-gray-600">
                              {product.brand}
                            </span>
                          )}
                          {product.category && !product.brand && (
                            <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded-full text-gray-600">
                              {product.category}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                  <div className="p-2 border-t border-gray-100">
                    <Button 
                      variant="link" 
                      className="w-full text-joy-red justify-center"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
                        setShowResults(false);
                      }}
                    >
                      View all results
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </div>
          )}
          
          {/* Right Side Navigation */}
          <div className="flex items-center space-x-4 ml-auto">
            {/* Become a Seller Button - hide for admin users, users with pending admin requests, and show only for logged in users */}
            {isLoggedIn && !isAdminUser() && !hasPendingAdminRequest && (
            <Button 
              variant="outline" 
              size="sm" 
              className="hidden sm:flex items-center gap-1 text-joy-red border-joy-red hover:bg-joy-red/10"
              onClick={() => setSellerModalOpen(true)}
            >
              <Store className="h-4 w-4 mr-1" />
              Become a Seller
            </Button>
            )}
            
            {/* Seller Application Modal */}
            <SellerApplicationModal 
              open={sellerModalOpen} 
              onOpenChange={setSellerModalOpen} 
            />
            
            {/* Notifications Bell - hide for users with pending admin requests */}
            {!hasPendingAdminRequest && (
            <Link to={isAdminUser() ? "/admin/orders" : "/account/notifications"} className="text-gray-700 hover:text-joy-red relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-joy-red" variant="destructive">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              )}
            </Link>
            )}

            {/* Profile Button */}
            {isLoggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-joy-red text-white">
                        {user ? user.name.substring(0, 2).toUpperCase() : "JD"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to={isAdminUser() ? "/admin/profile" : "/account"} className="flex items-center">
                      <User className="mr-2 h-4 w-4" />
                      <span>My Account</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={handleLogout} 
                    className="text-red-600"
                  >
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full"
                asChild
              >
                <Link to="/login">
                  <User className="h-5 w-5" />
                </Link>
              </Button>
            )}
            
            {/* Cart Button - hide for admin users and users with pending admin requests */}
            {!isAdminUser() && !hasPendingAdminRequest && (
            <Link to="/cart" className="text-gray-700 hover:text-joy-red relative">
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <Badge className="absolute -top-4 -right-4 bg-joy-red" variant="destructive">
                  {totalItems}
                </Badge>
              )}
            </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
