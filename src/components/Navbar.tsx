import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, ShoppingCart, Search, User, LogIn, UserPlus, GanttChart, LogOut, ShoppingBag, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCart } from "@/hooks/use-cart";
import { useNotifications } from "@/hooks/use-notifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import logo_ntan from "./logo_ntan.png"


const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const isMobile = useIsMobile();
  const { totalItems } = useCart();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  
  const categories = [
    { name: "New Arrivals", path: "/category/new-arrivals" },
    { name: "Women", path: "/category/women" },
    { name: "Men", path: "/category/men" },
    { name: "Accessories", path: "/category/accessories" },
    { name: "Sale", path: "/category/sale" },
  ];

  useEffect(() => {
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    const adminStatus = localStorage.getItem("isAdmin") === "true";
    const storedUserName = localStorage.getItem("userName");
    
    setIsLoggedIn(loginStatus);
    setIsAdmin(adminStatus);
    setUserName(storedUserName || "User");
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("isAdmin");
    setIsLoggedIn(false);
    setIsAdmin(false);
    navigate("/");
  };

  const getAllProducts = () => {
    // First check if there are admin-added products in localStorage
    const productsDataString = localStorage.getItem("productsData");
    
    // Add debug logging
    console.log("Raw productsData from localStorage:", productsDataString);
    
    // Parse the admin products if available
    let adminProducts = [];
    try {
      if (productsDataString) {
        const parsedProducts = JSON.parse(productsDataString);
        console.log("Parsed admin products:", parsedProducts);
        
        // Ensure we have a valid array of products
        if (Array.isArray(parsedProducts) && parsedProducts.length > 0) {
          adminProducts = parsedProducts;
          console.log("Using admin products for search:", adminProducts);
          
          // If we found admin products, return them immediately
          return adminProducts;
        }
      }
    } catch (error) {
      console.error("Error parsing admin products:", error);
    }
    
    // If we reach here, either no admin products were found or there was an error
    // Return empty array instead of sample products
    console.log("No admin products found, returning empty array");
    return [];
  };

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setSearchResults([]);
      return;
    }

    const allProducts = getAllProducts();
    console.log("Products to search through:", allProducts);
    const searchTermLower = searchTerm.toLowerCase();
    console.log("Search term:", searchTermLower);
    
    // Implement partial matching - find products that contain the search term in name or category
    const filtered = allProducts.filter(product => {
      const nameMatch = product.name.toLowerCase().includes(searchTermLower);
      const categoryMatch = product.category?.toLowerCase().includes(searchTermLower);
      
      // Split the search term into words for more flexible matching
      if (!nameMatch && !categoryMatch && searchTermLower.includes(' ')) {
        const searchWords = searchTermLower.split(' ').filter(word => word.length > 0);
        return searchWords.some(word => 
          product.name.toLowerCase().includes(word) || 
          (product.category && product.category.toLowerCase().includes(word))
        );
      }
      
      return nameMatch || categoryMatch;
    });
    
    console.log("Filtered search results:", filtered);
    setSearchResults(filtered.slice(0, 5));
  }, [searchTerm]);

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

  const handleSearchFocus = () => {
    if (searchTerm) {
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
      console.log("Navbar - Navigating to search page with query:", searchTerm.trim());
      setShowResults(false);
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      console.log("Navbar - Navigating to search page with no query");
      setShowResults(false);
      navigate(`/search`); // Navigate to search without query to show all admin products
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center">
            <img src={logo_ntan} alt="ntan" className="h-16" />
          </Link>
          
          {!isMobile && (
            <nav className="hidden md:flex space-x-8 ml-8">
              {categories.map((category) => (
                <Link 
                  key={category.name} 
                  to={category.path} 
                  className="nav-link"
                >
                  {category.name}
                </Link>
              ))}
            </nav>
          )}
          
          <div className="hidden md:flex flex-1 justify-center mx-4 search-container relative">
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md">
              <Input
                type="text"
                placeholder="Search for products..."
                className="pl-9 focus:border-joy-red focus:ring-joy-red w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={handleSearchFocus}
              />
              <button type="submit" className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-joy-red">
                <Search className="h-4 w-4" />
              </button>
              
              {searchResults.length > 0 && showResults && (
                <div className="absolute z-50 mt-1 w-full bg-white rounded-md shadow-lg max-h-60 overflow-auto border border-gray-200">
                  {searchResults.map(product => (
                    <Link 
                      to={`/product/${product.id}`} 
                      key={product.id} 
                      className="flex items-center p-2 hover:bg-gray-100 cursor-pointer"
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
                          <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded-full text-gray-600">
                            {product.category}
                          </span>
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
                        if (searchTerm.trim()) {
                          console.log("Navbar - View all results with query:", searchTerm.trim());
                          navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
                        } else {
                          console.log("Navbar - View all results with no query");
                          navigate('/search');
                        }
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
          
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <>
                {/* Notifications Bell */}
                <Link to="/account/notifications" className="text-gray-700 hover:text-joy-red relative">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <Badge className="absolute -top-2 -right-2 bg-joy-red" variant="destructive">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Badge>
                  )}
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-joy-red text-white">
                          {userName ? userName.substring(0, 2).toUpperCase() : "JD"}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {isAdmin && (
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="flex items-center">
                          <GanttChart className="mr-2 h-4 w-4" />
                          <span>Admin Dashboard</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                      <Link to="/account" className="flex items-center">
                        <User className="mr-2 h-4 w-4" />
                        <span>My Account</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/account" className="flex items-center">
                        <ShoppingBag className="mr-2 h-4 w-4" />
                        <span>My Orders</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/account/notifications" className="flex items-center">
                        <Bell className="mr-2 h-4 w-4" />
                        <span>Notifications</span>
                        {unreadCount > 0 && (
                          <Badge className="ml-auto bg-joy-red" variant="destructive">
                            {unreadCount}
                          </Badge>
                        )}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={handleLogout} 
                      className="text-red-600"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Sign Out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-gray-700 hover:text-joy-red"
                  asChild
                >
                  <Link to="/login" className="flex items-center gap-1">
                    <LogIn className="h-4 w-4" />
                    <span className="hidden sm:inline">Login</span>
                  </Link>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-gray-700 hover:text-joy-red"
                  asChild
                >
                  <Link to="/signup" className="flex items-center gap-1">
                    <UserPlus className="h-4 w-4" />
                    <span className="hidden sm:inline">Sign Up</span>
                  </Link>
                </Button>
              </div>
            )}
            
            <Link to="/cart" className="text-gray-700 hover:text-joy-red relative">
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-joy-red" variant="destructive">
                  {totalItems}
                </Badge>
              )}
            </Link>
            
            {isMobile && (
              <Button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                variant="ghost"
                size="icon"
                className="md:hidden"
              >
                {isMenuOpen ? <X /> : <Menu />}
              </Button>
            )}
          </div>
        </div>
        
        {isMobile && isMenuOpen && (
          <div className="md:hidden py-4 animate-fade-in">
            <form onSubmit={handleSearchSubmit} className="relative mb-4 search-container">
              <Input
                type="text"
                placeholder="Search..."
                className="pl-9 focus:border-joy-red focus:ring-joy-red w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={handleSearchFocus}
              />
              <button type="submit" className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-joy-red">
                <Search className="h-4 w-4" />
              </button>
              
              {searchResults.length > 0 && showResults && (
                <div className="absolute z-50 mt-1 w-full bg-white rounded-md shadow-lg max-h-60 overflow-auto border border-gray-200">
                  {searchResults.map(product => (
                    <Link 
                      to={`/product/${product.id}`} 
                      key={product.id} 
                      className="flex items-center p-2 hover:bg-gray-100 cursor-pointer"
                      onClick={() => {
                        handleProductClick(product.id);
                        setIsMenuOpen(false);
                      }}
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
                          <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded-full text-gray-600">
                            {product.category}
                          </span>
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
                        if (searchTerm.trim()) {
                          console.log("Navbar - Mobile view all results with query:", searchTerm.trim());
                          navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
                        } else {
                          console.log("Navbar - Mobile view all results with no query");
                          navigate('/search');
                        }
                        setShowResults(false);
                        setIsMenuOpen(false);
                      }}
                    >
                      View all results
                    </Button>
                  </div>
                </div>
              )}
            </form>
            
            <nav className="flex flex-col space-y-4">
              {categories.map((category) => (
                <Link
                  key={category.name}
                  to={category.path}
                  className="nav-link text-lg py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {category.name}
                </Link>
              ))}
              
              <div className="flex flex-col space-y-2 mt-4 pt-4 border-t border-gray-100">
                {!isLoggedIn ? (
                  <>
                    <Link 
                      to="/login" 
                      className="flex items-center gap-2 py-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <LogIn className="h-5 w-5" />
                      <span>Login</span>
                    </Link>
                    <Link 
                      to="/signup" 
                      className="flex items-center gap-2 py-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <UserPlus className="h-5 w-5" />
                      <span>Sign Up</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link 
                      to="/account/notifications" 
                      className="flex items-center gap-2 py-2 relative"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <Bell className="h-5 w-5" />
                      <span>Notifications</span>
                      {unreadCount > 0 && (
                        <Badge className="ml-auto bg-joy-red" variant="destructive">
                          {unreadCount}
                        </Badge>
                      )}
                    </Link>
                    {isAdmin && (
                      <Link 
                        to="/admin" 
                        className="flex items-center gap-2 py-2"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        <GanttChart className="h-5 w-5" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}
                    <Link 
                      to="/account" 
                      className="flex items-center gap-2 py-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <User className="h-5 w-5" />
                      <span>My Account</span>
                    </Link>
                    <button 
                      onClick={() => {
                        handleLogout();
                        setIsMenuOpen(false);
                      }}
                      className="flex items-center gap-2 py-2 text-red-600"
                    >
                      <LogOut className="h-5 w-5" />
                      <span>Sign Out</span>
                    </button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
