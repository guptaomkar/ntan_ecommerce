import { useState, useEffect } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { ChevronRight, Filter, Star, ArrowUpDown, Check, Trash2, AlertCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

// Define product type
interface Product {
  id: string | number;
  name: string;
  price: number;
  image: string;
  category: string;
  rating: number;
  inStock?: boolean;
  originalPrice?: number;
  isSale?: boolean;
  isNew?: boolean;
  description?: string;
}

// Rating component
const RatingDisplay = ({ rating }: { rating: number }) => {
  return (
    <div className="flex items-center">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i < Math.floor(rating) ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
          }`}
        />
      ))}
      <span className="ml-1 text-sm text-gray-600">{rating.toFixed(1)}</span>
    </div>
  );
};

// Main search results component
const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const navigate = useNavigate();
  
  // Filter states
  const [filteredResults, setFilteredResults] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2500]); // Price range in rupees (₹)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number>(0);
  const [availability, setAvailability] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("relevance");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  // Delete confirmation dialog state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Check if user is admin
  useEffect(() => {
    const adminStatus = localStorage.getItem("isAdmin") === "true";
    setIsAdmin(adminStatus);
  }, []);
  
  // Get all products function (same as in Navbar)
  const getAllProducts = (): Product[] => {
    // First check if there are admin-added products in localStorage
    const productsDataString = localStorage.getItem("productsData");
    console.log("SearchResults - Raw productsData from localStorage:", productsDataString);
    
    // Parse the admin products if available
    let adminProducts: Product[] = [];
    try {
      if (productsDataString) {
        const parsedProducts = JSON.parse(productsDataString);
        console.log("SearchResults - Parsed admin products:", parsedProducts);
        
        // Ensure we have a valid array of products
        if (Array.isArray(parsedProducts) && parsedProducts.length > 0) {
          adminProducts = parsedProducts;
          console.log("SearchResults - Using admin products for search:", adminProducts);
          
          // If we found admin products, return them immediately
          return adminProducts;
        }
      }
    } catch (error) {
      console.error("SearchResults - Error parsing admin products:", error);
    }
    
    // If we reach here, either no admin products were found or there was an error
    // Return empty array as we're removing demo products
    console.log("SearchResults - No admin products found, returning empty array");
    return [];
  };
  
  // Load products
  useEffect(() => {
    const products = getAllProducts();
    setAllProducts(products);
  }, []);

  // Handle product deletion
  const handleDeleteClick = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation(); // Prevent navigating to product detail
    setProductToDelete(product);
    setIsDeleteDialogOpen(true);
  };
  
  // Confirm product deletion
  const confirmDeleteProduct = () => {
    if (!productToDelete) return;
    
    try {
      // Remove from productsData
      const productsDataString = localStorage.getItem("productsData");
      if (productsDataString) {
        let productsData = JSON.parse(productsDataString);
        productsData = productsData.filter((p: Product) => 
          p.id.toString() !== productToDelete.id.toString()
        );
        localStorage.setItem("productsData", JSON.stringify(productsData));
      }
      
      // Remove from products by category
      const productsString = localStorage.getItem("products");
      if (productsString) {
        const products = JSON.parse(productsString);
        
        // Iterate through categories to find and remove the product
        Object.keys(products).forEach(category => {
          products[category] = products[category].filter(
            (p: Product) => p.id.toString() !== productToDelete.id.toString()
          );
        });
        
        localStorage.setItem("products", JSON.stringify(products));
      }
      
      // Update allProducts state and refilter results
      const updatedProducts = allProducts.filter(
        p => p.id.toString() !== productToDelete.id.toString()
      );
      setAllProducts(updatedProducts);
      
      // Show success toast
      toast.success(`${productToDelete.name} has been deleted successfully`);
      
      // Close the dialog
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error("Failed to delete product. Please try again.");
    }
  };

  // Get all available categories from products
  const categories = Array.from(new Set(allProducts.map(product => product.category)));
  
  // Handle search and filtering
  useEffect(() => {
    // Scroll to top when component mounts or query changes
    window.scrollTo(0, 0);
    
    let results = [...allProducts];
    console.log("SearchResults - Initial results:", results);
    console.log("SearchResults - Search query:", query);
    
    // Filter by search query with partial matching
    if (query && query.trim() !== "") {
      const queryLower = query.toLowerCase();
      
      console.log("SearchResults - Filtering products with query:", queryLower);
      console.log("SearchResults - Products before filtering:", results.map(p => p.name));
      
      results = results.filter(product => {
        const nameMatch = product.name.toLowerCase().includes(queryLower);
        const categoryMatch = product.category?.toLowerCase().includes(queryLower);
        
        console.log(`Product: ${product.name}, Query: ${queryLower}`);
        console.log(`Name match: ${nameMatch}, Category match: ${categoryMatch}`);
        
        // Split the search term into words for more flexible matching
        let wordMatch = false;
        if (!nameMatch && !categoryMatch && queryLower.includes(' ')) {
          const searchWords = queryLower.split(' ').filter(word => word.length > 0);
          wordMatch = searchWords.some(word => {
            const wordNameMatch = product.name.toLowerCase().includes(word);
            const wordCategoryMatch = product.category && product.category.toLowerCase().includes(word);
            console.log(`Word: ${word}, Word name match: ${wordNameMatch}, Word category match: ${wordCategoryMatch}`);
            return wordNameMatch || wordCategoryMatch;
          });
        }
        
        const result = nameMatch || categoryMatch || wordMatch;
        console.log(`Final match result for ${product.name}: ${result}`);
        return result;
      });
      
      console.log("SearchResults - Filtered products:", results.map(p => p.name));
    } else {
      // If no query is provided, show all admin products
      console.log("No query provided - showing all admin products:", results.map(p => p.name));
    }
    
    console.log("SearchResults - After search query filtering:", results);
    
    // Apply category filter
    if (selectedCategories.length > 0) {
      results = results.filter(product => 
        product.category && selectedCategories.includes(product.category)
      );
      console.log("SearchResults - After category filtering:", results);
    }
    
    // Apply price range filter
    results = results.filter(product => 
      product.price >= priceRange[0] && product.price <= priceRange[1]
    );
    console.log("SearchResults - After price filtering:", results);
    
    // Apply rating filter
    if (minRating > 0) {
      results = results.filter(product => product.rating >= minRating);
      console.log("SearchResults - After rating filtering:", results);
    }
    
    // Apply availability filter
    if (availability === "inStock") {
      results = results.filter(product => product.inStock);
      console.log("SearchResults - After inStock filtering:", results);
    } else if (availability === "outOfStock") {
      results = results.filter(product => !product.inStock);
      console.log("SearchResults - After outOfStock filtering:", results);
    }
    
    // Apply sorting
    switch (sortBy) {
      case "priceLowToHigh":
        results.sort((a, b) => a.price - b.price);
        break;
      case "priceHighToLow":
        results.sort((a, b) => b.price - a.price);
        break;
      case "rating":
        results.sort((a, b) => b.rating - a.rating);
        break;
      default:
        // Keep default relevance sorting (which is based on the search query match)
        break;
    }
    
    console.log("SearchResults - Final filtered results:", results);
    setFilteredResults(results);
  }, [query, selectedCategories, priceRange, minRating, availability, sortBy, allProducts]);
  
  // Handler for category selection in filters
  const handleCategoryChange = (category: string) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter(c => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };
  
  // Handle search form submission
  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const searchQuery = formData.get("searchQuery") as string;
    if (searchQuery.trim()) {
      setSearchParams({ q: searchQuery.trim() });
    }
  };
  
  // Reset all filters
  const resetFilters = () => {
    setPriceRange([0, 2500]);
    setSelectedCategories([]);
    setMinRating(0);
    setAvailability("all");
    setSortBy("relevance");
  };
  
  // Product click handler
  const handleProductClick = (productId: string | number) => {
    navigate(`/product/${productId}`);
  };
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex items-center">
            <Link to="/" className="text-gray-600 hover:text-joy-red">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <span className="text-gray-900">Search Results</span>
          </div>
          
          <h1 className="text-2xl font-bold mt-4 mb-2">
            {query ? `Search results for "${query}"` : "All Products"}
          </h1>
          
          <form onSubmit={handleSearch} className="flex gap-2 mb-6">
            <Input 
              name="searchQuery"
              defaultValue={query}
              placeholder="Search products..."
              className="max-w-md"
            />
            <Button type="submit">Search</Button>
          </form>
          
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center">
              <p className="text-gray-600">
                {filteredResults.length} {filteredResults.length === 1 ? 'result' : 'results'} found
                {!query && " (showing all admin products)"}
              </p>
              
              {(selectedCategories.length > 0 || minRating > 0 || availability !== "all" || sortBy !== "relevance" || priceRange[0] > 0 || priceRange[1] < 2500) && (
                <Button 
                  variant="link" 
                  className="text-joy-red ml-4"
                  onClick={resetFilters}
                >
                  Reset Filters
                </Button>
              )}
            </div>
            
            <div className="flex items-center gap-2 md:ml-auto">
              <Label htmlFor="sort" className="whitespace-nowrap">Sort by:</Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger id="sort" className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Relevance</SelectItem>
                  <SelectItem value="priceLowToHigh">Price: Low to High</SelectItem>
                  <SelectItem value="priceHighToLow">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Rating</SelectItem>
                </SelectContent>
              </Select>
              
              <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="md:hidden">
                    <Filter className="h-4 w-4 mr-2" />
                    Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] sm:w-[400px]">
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                    <SheetDescription>
                      Narrow down your search results.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="mt-6 flex flex-col gap-6">
                    {/* Mobile filter panel - same filters as desktop */}
                    <div>
                      <h3 className="font-medium mb-3">Categories</h3>
                      <div className="space-y-2">
                        {categories.map((category) => (
                          <div key={category as string} className="flex items-center gap-2">
                            <Checkbox
                              id={`mobile-category-${category as string}`}
                              checked={selectedCategories.includes(category as string)}
                              onCheckedChange={() => handleCategoryChange(category as string)}
                            />
                            <Label
                              htmlFor={`mobile-category-${category as string}`}
                              className="text-sm font-normal cursor-pointer"
                            >
                              {category as string}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h3 className="font-medium mb-3">Price Range</h3>
                      <div className="px-2">
                        <Slider
                          defaultValue={[0, 2500]}
                          max={2500}
                          step={50}
                          value={priceRange}
                          onValueChange={(value) => setPriceRange(value as [number, number])}
                          className="mb-6"
                        />
                        <div className="flex items-center justify-between">
                          <p className="text-right w-20">
                            <span>₹{priceRange[0]}</span>
                            <span>₹{priceRange[1]}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h3 className="font-medium mb-3">Rating</h3>
                      <RadioGroup value={String(minRating)} onValueChange={(value) => setMinRating(Number(value))}>
                        {[4, 3, 2, 1, 0].map((rating) => (
                          <div key={rating} className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value={String(rating)} id={`mobile-rating-${rating}`} />
                            <Label htmlFor={`mobile-rating-${rating}`} className="cursor-pointer">
                              {rating > 0 ? (
                                <div className="flex items-center">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`h-4 w-4 ${
                                        i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
                                      }`}
                                    />
                                  ))}
                                  <span className="ml-1 text-sm">& Up</span>
                                </div>
                              ) : (
                                "All Ratings"
                              )}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h3 className="font-medium mb-3">Availability</h3>
                      <RadioGroup value={availability} onValueChange={setAvailability}>
                        <div className="flex items-center space-x-2 mb-2">
                          <RadioGroupItem value="all" id="mobile-availability-all" />
                          <Label htmlFor="mobile-availability-all" className="cursor-pointer">All</Label>
                        </div>
                        <div className="flex items-center space-x-2 mb-2">
                          <RadioGroupItem value="inStock" id="mobile-availability-in-stock" />
                          <Label htmlFor="mobile-availability-in-stock" className="cursor-pointer">In Stock</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="outOfStock" id="mobile-availability-out-stock" />
                          <Label htmlFor="mobile-availability-out-stock" className="cursor-pointer">Out of Stock</Label>
                        </div>
                      </RadioGroup>
                    </div>
                    
                    <div className="mt-auto">
                      <SheetClose asChild>
                        <Button className="w-full" variant="outline" onClick={resetFilters}>
                          Reset All Filters
                        </Button>
                      </SheetClose>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col md:flex-row gap-8">
          {/* Desktop Filter Panel */}
          <div className="hidden md:block w-64 shrink-0">
            <div className="bg-white rounded-lg border p-6 space-y-6 sticky top-20">
              <h2 className="font-semibold text-lg mb-4">Filters</h2>
              
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Categories</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3 space-y-2">
                  {categories.map((category) => (
                    <div key={category as string} className="flex items-center gap-2">
                      <Checkbox
                        id={`category-${category as string}`}
                        checked={selectedCategories.includes(category as string)}
                        onCheckedChange={() => handleCategoryChange(category as string)}
                      />
                      <Label
                        htmlFor={`category-${category as string}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {category as string}
                      </Label>
                    </div>
                  ))}
                </CollapsibleContent>
              </Collapsible>
              
              <Separator />
              
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Price Range</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <div className="px-2">
                    <Slider
                      defaultValue={[0, 2500]}
                      max={2500}
                      step={50}
                      value={priceRange}
                      onValueChange={(value) => setPriceRange(value as [number, number])}
                      className="mb-6"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-right w-20">
                        <span>₹{priceRange[0]}</span>
                        <span>₹{priceRange[1]}</span>
                      </p>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
              
              <Separator />
              
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Rating</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <RadioGroup value={String(minRating)} onValueChange={(value) => setMinRating(Number(value))}>
                    {[4, 3, 2, 1, 0].map((rating) => (
                      <div key={rating} className="flex items-center space-x-2 mb-2">
                        <RadioGroupItem value={String(rating)} id={`rating-${rating}`} />
                        <Label htmlFor={`rating-${rating}`} className="cursor-pointer">
                          {rating > 0 ? (
                            <div className="flex items-center">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 ${
                                    i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
                                  }`}
                                />
                              ))}
                              <span className="ml-1 text-sm">& Up</span>
                            </div>
                          ) : (
                            "All Ratings"
                          )}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </CollapsibleContent>
              </Collapsible>
              
              <Separator />
              
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Availability</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <RadioGroup value={availability} onValueChange={setAvailability}>
                    <div className="flex items-center space-x-2 mb-2">
                      <RadioGroupItem value="all" id="availability-all" />
                      <Label htmlFor="availability-all" className="cursor-pointer">All</Label>
                    </div>
                    <div className="flex items-center space-x-2 mb-2">
                      <RadioGroupItem value="inStock" id="availability-in-stock" />
                      <Label htmlFor="availability-in-stock" className="cursor-pointer">In Stock</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="outOfStock" id="availability-out-stock" />
                      <Label htmlFor="availability-out-stock" className="cursor-pointer">Out of Stock</Label>
                    </div>
                  </RadioGroup>
                </CollapsibleContent>
              </Collapsible>
              
              <Button className="w-full mt-4" variant="outline" onClick={resetFilters}>
                Reset All Filters
              </Button>
            </div>
          </div>
          
          {/* Search Results */}
          <div className="flex-1">
            {filteredResults.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredResults.map((product) => (
                  <div 
                    key={product.id} 
                    className="bg-white rounded-lg border overflow-hidden hover:shadow-md transition-shadow cursor-pointer relative"
                    onClick={() => handleProductClick(product.id)}
                  >
                    {/* Add Delete Button for admins */}
                    {isAdmin && (
                      <button
                        className="absolute top-2 right-2 bg-white/80 hover:bg-red-100 p-1.5 rounded-full text-red-500 hover:text-red-700 z-10 transition-colors"
                        onClick={(e) => handleDeleteClick(e, product)}
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    )}
                    <div className="aspect-square overflow-hidden">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between items-start">
                        <h3 className="font-medium text-gray-900 mb-1">{product.name}</h3>
                      </div>
                      <RatingDisplay rating={product.rating} />
                      <div className="flex items-center justify-between mt-2">
                        <p className="font-semibold">₹{product.price.toFixed(2)}</p>
                        <Badge variant={product.inStock ? "outline" : "secondary"}>
                          {product.inStock ? "In Stock" : "Out of Stock"}
                        </Badge>
                      </div>
                      <Badge variant="outline" className="mt-2">{product.category}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="bg-gray-100 rounded-full p-6 mb-4">
                  <Filter className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">No results found</h3>
                <p className="text-gray-600 text-center max-w-md">
                  {query ? 
                    "We couldn't find any products matching your search criteria. Try adjusting your filters or search for something else." : 
                    "No products have been added by the admin yet. Products added by the admin will appear here."}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{productToDelete?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start space-x-2 bg-amber-50 p-3 rounded-md border border-amber-200">
            <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-700">
              Permanently deleting this product will remove it from all areas of the system, including any active carts that contain it.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDeleteProduct}>
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
};

export default SearchResults;
