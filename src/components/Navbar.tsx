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
  const { user, isLoggedIn, isAdminUser, logout, hasPendingAdminRequest } = useAuth();  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedResultIndex, setSelectedResultIndex] = useState(-1);
  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const isMobile = useIsMobile();
  const { totalItems } = useCart();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate("/");
  };
  
  // Function to highlight search terms in text
  const highlightSearchTerms = (text: string, searchQuery: string): string => {
    if (!text || !searchQuery) return text;
    
    const queryWords = searchQuery.toLowerCase().trim().split(/\s+/).filter(word => word.length > 0);
    let highlightedText = text;
    
    queryWords.forEach(word => {
      const regex = new RegExp(`(${word})`, 'gi');
      highlightedText = highlightedText.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
    });
    
    return highlightedText;
  };  // Enhanced product fetching function - now fetches all products for consistent client-side search
  const fetchProductsFromAPI = async () => {
    try {
      const params = new URLSearchParams();
      params.append('pageSize', '100'); // Get all products for comprehensive search
      params.append('page', '1');
      // Remove keyword parameter to get all products, we'll filter client-side
      
      const response = await fetch(`/api/products?${params.toString()}`);
      
      if (response.ok) {
        const data = await response.json();
        if (data && data.products) {
          return data.products.map((product: any) => ({
            ...product,
            id: product._id || product.id,
            image: product.images?.[0] || product.image || '/placeholder.svg'
          }));
        }
      }
    } catch (error) {
      console.error("Error fetching products from API:", error);
      
      // Fallback to localStorage as last resort
      const productsDataString = localStorage.getItem("productsData");
      if (productsDataString) {
        try {
          const parsedProducts = JSON.parse(productsDataString);
          if (Array.isArray(parsedProducts) && parsedProducts.length > 0) {
            return parsedProducts.map(product => ({
              ...product,
              id: product._id || product.id,
              image: product.images?.[0] || product.image || '/placeholder.svg'
            }));
          }
        } catch (localError) {
          console.error("Error parsing localStorage products:", localError);
        }
      }
    }
    
    return [];
  };// Enhanced search function with better partial matching
  const searchProducts = (searchQuery: string, products: any[]) => {
    const query = searchQuery.toLowerCase().trim();
    
    if (!query) return [];
    
    // Split search query into individual words for partial matching
    const queryWords = query.split(/\s+/).filter(word => word.length > 0);
    
    console.log("🔍 Search query words:", queryWords);
    
    const scoredResults = products.map(product => {
      let score = 0;
      const productName = (product.name || '').toLowerCase();
      const productCategory = (product.category || '').toLowerCase();
      const productBrand = (product.brand || '').toLowerCase();
      const productDescription = (product.description || '').toLowerCase();
      
      // Split product name into words for better matching
      const productNameWords = productName.split(/\s+/).filter(word => word.length > 0);
      
      // SCORING SYSTEM for better relevance
      
      // 1. Exact phrase match in name (highest score)
      if (productName.includes(query)) {
        score += 100;
        console.log(`🎯 Exact phrase match for "${product.name}": +100`);
      }
      
      // 2. All query words found in product name
      const nameWordsMatched = queryWords.filter(queryWord => 
        productNameWords.some(nameWord => nameWord.includes(queryWord))
      );
      if (nameWordsMatched.length === queryWords.length) {
        score += 80;
        console.log(`🎯 All words match for "${product.name}": +80`);
      } else if (nameWordsMatched.length > 0) {
        score += nameWordsMatched.length * 20; // Partial word matches
        console.log(`🎯 Partial words match for "${product.name}": +${nameWordsMatched.length * 20} (${nameWordsMatched.length}/${queryWords.length} words)`);
      }
      
      // 3. Individual word matching (for cases like "vivo t3 zynex")
      queryWords.forEach(queryWord => {
        // Check if any product name word starts with query word
        if (productNameWords.some(nameWord => nameWord.startsWith(queryWord))) {
          score += 30;
          console.log(`🎯 Word starts with "${queryWord}" in "${product.name}": +30`);
        }
        // Check if any product name word contains query word
        else if (productNameWords.some(nameWord => nameWord.includes(queryWord))) {
          score += 20;
          console.log(`🎯 Word contains "${queryWord}" in "${product.name}": +20`);
        }
        // Check if product name contains query word anywhere
        else if (productName.includes(queryWord)) {
          score += 15;
          console.log(`🎯 Name contains "${queryWord}" in "${product.name}": +15`);
        }
      });
      
      // 4. Brand matching
      if (productBrand && queryWords.some(word => productBrand.includes(word))) {
        score += 25;
        console.log(`🎯 Brand match for "${product.name}": +25`);
      }
      
      // 5. Category matching
      if (productCategory && queryWords.some(word => productCategory.includes(word))) {
        score += 15;
        console.log(`🎯 Category match for "${product.name}": +15`);
      }
      
      // 6. Description matching (lower priority)
      if (productDescription && queryWords.some(word => productDescription.includes(word))) {
        score += 5;
      }
      
      // 7. Check tags if available
      if (Array.isArray(product.tags)) {
        const tagsText = product.tags.join(' ').toLowerCase();
        if (queryWords.some(word => tagsText.includes(word))) {
          score += 10;
        }
      }
      
      // 8. Check specifications
      if (Array.isArray(product.specifications)) {
        const specsText = product.specifications
          .map(spec => `${spec.name || ''} ${spec.value || ''}`)
          .join(' ')
          .toLowerCase();
        if (queryWords.some(word => specsText.includes(word))) {
          score += 8;
        }
      }
      
      // 9. Check features if available
      if (Array.isArray(product.features)) {
        const featuresText = product.features.join(' ').toLowerCase();
        if (queryWords.some(word => featuresText.includes(word))) {
          score += 8;
        }
      }
      
      return { ...product, searchScore: score };
    });
    
    // Filter products with score > 0 and sort by relevance
    const filteredResults = scoredResults
      .filter(product => product.searchScore > 0)
      .sort((a, b) => b.searchScore - a.searchScore);
    
    console.log("🏆 Top search results:", filteredResults.slice(0, 5).map(p => ({ 
      name: p.name, 
      score: p.searchScore 
    })));
    
    return filteredResults;
  };  // Debounced search function - now uses all products with client-side search for consistency
  useEffect(() => {
    if (searchTerm.trim() === "") {
      setSearchResults([]);
      setShowResults(false);
      setIsSearching(false);
      return;
    }

    // Don't search for very short terms (less than 2 characters)
    if (searchTerm.trim().length < 2) {
      setSearchResults([]);
      setShowResults(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    
    // Debounce the search by 300ms (reduced for better responsiveness)
    const timeoutId = setTimeout(async () => {
      try {
        console.log("🔍 Searching for:", searchTerm, "with client-side search");
        
        // Fetch all products from API (no search filter)
        const allProducts = await fetchProductsFromAPI();
        
        console.log("🎯 Fetched", allProducts.length, "products from API");
        
        // Apply client-side search with scoring (same as SearchResults page)
        const searchResults = searchProducts(searchTerm, allProducts);
        
        console.log("🎯 Found", searchResults.length, "matching products after client-side search");
        if (searchResults.length > 0) {
          console.log("📊 Top search results:", searchResults.slice(0, 3).map(p => ({ name: p.name, score: p.searchScore })));
        }
        
        setSearchResults(searchResults.slice(0, 8)); // Show up to 8 results
        setShowResults(searchResults.length > 0);
        setIsSearching(false);
      } catch (error) {
        console.error("Error in search:", error);
        setSearchResults([]);
        setShowResults(false);
        setIsSearching(false);
      }
    }, 300); // Reduced delay for better UX
    
    return () => {
      clearTimeout(timeoutId);
    };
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
  };  const handleProductClick = (productId: number | string) => {
    setShowResults(false);
    setSearchTerm("");
    setSelectedResultIndex(-1);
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
    // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowResults(false);
      setSelectedResultIndex(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedResultIndex(prev => 
        prev < searchResults.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedResultIndex(prev => prev > -1 ? prev - 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedResultIndex >= 0 && selectedResultIndex < searchResults.length) {
        handleProductClick(searchResults[selectedResultIndex].id);
      } else {
        handleSearchSubmit(e);
      }
    }
  };

  // Reset selected index when search results change
  useEffect(() => {
    setSelectedResultIndex(-1);
  }, [searchResults]);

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
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md mx-auto">              <Input
                type="text"
                placeholder="Search for products..."
                className="pl-9 focus:border-ntan-red focus:ring-ntan-red w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={handleSearchFocus}
                onKeyDown={handleKeyDown}
              />
              <button type="submit" className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-ntan-red transition-colors">
                <Search className="h-4 w-4" />
              </button>
              
              {/* Loading indicator */}
              {isSearching && searchTerm.trim() && (
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-ntan-red border-t-transparent"></div>
                </div>
              )}
                {/* Search Results Dropdown */}
              {showResults && searchResults.length > 0 && (
                <div className="absolute z-50 mt-1 w-full bg-white rounded-lg shadow-lg max-h-80 overflow-hidden border border-gray-200 animate-in fade-in-50 duration-200">
                  <div className="py-2 px-3 border-b border-gray-100 bg-gray-50">
                    <p className="text-xs text-gray-500 font-medium">
                      Product Suggestions {searchResults.length > 0 && `(${searchResults.length})`}
                    </p>
                  </div>                  <div className="max-h-64 overflow-y-auto">
                    {searchResults.map((product, index) => {
                      // Highlight matching terms in product name
                      const highlightedName = highlightSearchTerms(product.name || '', searchTerm);
                      const isSelected = index === selectedResultIndex;
                      
                      return (
                        <div 
                          key={product.id} 
                          className={`flex items-center p-3 cursor-pointer transition-colors duration-150 border-b border-gray-50 last:border-b-0 ${
                            isSelected ? 'bg-ntan-red/10' : 'hover:bg-gray-50'
                          }`}
                          onClick={() => handleProductClick(product.id)}
                        >
                          <img 
                            src={product.image} 
                            alt={product.name} 
                            className="w-12 h-12 object-cover rounded-lg mr-3 flex-shrink-0 bg-gray-100"
                            onError={(e) => {
                              e.currentTarget.src = '/placeholder.svg';
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <div 
                              className="text-sm font-medium text-gray-900 truncate"
                              dangerouslySetInnerHTML={{ __html: highlightedName }}
                            />
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-sm font-semibold text-ntan-red">₹{product.price}</span>
                              {product.originalPrice && product.originalPrice > product.price && (
                                <span className="text-xs text-gray-500 line-through">₹{product.originalPrice}</span>
                              )}
                              {product.category && (
                                <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full text-gray-600 ml-auto">
                                  {product.category}
                                </span>
                              )}
                            </div>
                            {/* Show brand if available and different from category */}
                            {product.brand && product.brand !== product.category && (
                              <div className="text-xs text-gray-500 mt-1">
                                Brand: {product.brand}
                              </div>
                            )}
                          </div>
                          {/* Show relevance score in development */}
                          {process.env.NODE_ENV === 'development' && product.searchScore && (
                            <div className="text-xs text-gray-400 ml-2">
                              {product.searchScore}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-3 border-t border-gray-100 bg-gray-50">
                    <Button 
                      variant="ghost" 
                      className="w-full text-ntan-red hover:bg-ntan-red/10 justify-center text-sm font-medium"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
                        setShowResults(false);
                        setSearchTerm("");
                      }}
                    >
                      View all {searchResults.length === 8 ? "8+" : searchResults.length} results for "{searchTerm}"
                    </Button>
                  </div>
                </div>
              )}
              
              {/* No Results Message */}
              {showResults && searchResults.length === 0 && !isSearching && searchTerm.trim() && (
                <div className="absolute z-50 mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 animate-in fade-in-50 duration-200">
                  <div className="p-4 text-center">
                    <p className="text-sm text-gray-500">No products found for "{searchTerm}"</p>
                    <Button 
                      variant="ghost" 
                      className="mt-2 text-ntan-red hover:bg-ntan-red/10 text-sm"
                      onClick={() => {
                        navigate('/search');
                        setShowResults(false);
                        setSearchTerm("");
                      }}
                    >
                      Browse all products
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </div>
          )}
          
          {/* Right Side Navigation */}
          <div className="flex items-center space-x-4 ml-auto">            {/* Become a Seller Button - hide for admin users, users with pending admin requests, and show only for logged in users */}
            {isLoggedIn && !isAdminUser() && !hasPendingAdminRequest && (
            <Button 
              variant="outline" 
              size="sm" 
              className="hidden sm:flex items-center gap-1 text-ntan-red border-ntan-red hover:bg-ntan-red/10"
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
            <Link to={isAdminUser() ? "/admin/orders" : "/account/notifications"} className="text-gray-700 hover:text-ntan-red relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-2 -right-2 bg-ntan-red" variant="destructive">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              )}
            </Link>
            )}

            {/* Profile Button */}
            {isLoggedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-ntan-red text-white">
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
            <Link to="/cart" className="text-gray-700 hover:text-ntan-red relative">
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <Badge className="absolute -top-4 -right-4 bg-ntan-red" variant="destructive">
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
