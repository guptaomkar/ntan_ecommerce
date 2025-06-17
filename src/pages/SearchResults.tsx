import { useState, useEffect } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Filter,
  Star,
  ArrowUpDown,
  Check,
  Trash2,
  AlertCircle,
  Loader2,
} from "lucide-react";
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
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import axios from "axios";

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
            i < Math.floor(rating)
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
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
  const [loading, setLoading] = useState<boolean>(true);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000000]); // Price range in rupees (₹) up to 1 crore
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
  }, []);  // Fetch products from API - same method as Navbar for consistency
  const fetchProducts = async (searchQuery?: string) => {
    try {
      const params = new URLSearchParams();
      params.append('pageSize', '100'); // Get more products for comprehensive search
      params.append('page', '1');
      
      if (searchQuery && searchQuery.trim() !== '') {
        params.append('keyword', searchQuery.trim());
      }

      console.log(
        "SearchResults - Fetching products from API with params:",
        params.toString()
      );

      const response = await fetch(`/api/products?${params.toString()}`);
      
      if (response.ok) {
        const data = await response.json();
        if (data && data.products) {
          const apiProducts = data.products.map((product: any) => ({
            id: product._id || product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.images?.[0] || product.image || '/placeholder.svg',
            category: product.category,
            rating: product.rating || product.avgRating || 4.0,
            inStock: (product.countInStock || product.stock || 0) > 0,
            isSale: product.originalPrice && product.price < product.originalPrice,
            isNew: new Date(product.createdAt).getTime() > new Date().getTime() - 30 * 24 * 60 * 60 * 1000,
            description: product.description,
            brand: product.brand,
            tags: product.tags,
            specifications: product.specifications,
            features: product.features
          }));          console.log(
            "SearchResults - Fetched products from API:",
            apiProducts.map((p) => p.name)
          );
          console.log(
            "SearchResults - Products by category:",
            apiProducts.reduce((acc, p) => {
              acc[p.category] = (acc[p.category] || 0) + 1;
              return acc;
            }, {})
          );
          return apiProducts;
        }
      }
    } catch (error) {
      console.error("SearchResults - Error fetching products from API:", error);
      
      // Fallback to localStorage as last resort
      const productsDataString = localStorage.getItem("productsData");
      if (productsDataString) {
        try {
          const localProducts = JSON.parse(productsDataString);
          if (Array.isArray(localProducts)) {
            console.log("SearchResults - Falling back to localStorage products");
            return localProducts.map(product => ({
              ...product,
              id: product._id || product.id,
              image: product.images?.[0] || product.image || '/placeholder.svg'
            }));
          }
        } catch (localError) {
          console.error("SearchResults - Error parsing localStorage products:", localError);
        }
      }
    }

    return [];
  };

  // Enhanced search function with same scoring logic as Navbar - ensures consistency
  const searchProducts = (searchQuery: string, products: Product[]) => {
    const query = searchQuery.toLowerCase().trim();
    
    if (!query) return products; // Return all products if no search query
    
    // Split search query into individual words for partial matching
    const queryWords = query.split(/\s+/).filter(word => word.length > 0);
    
    console.log("SearchResults - Search query words:", queryWords);
    
    const scoredResults = products.map(product => {
      let score = 0;
      const productName = (product.name || '').toLowerCase();
      const productCategory = (product.category || '').toLowerCase();
      const productBrand = ((product as any).brand || '').toLowerCase();
      const productDescription = (product.description || '').toLowerCase();
      
      // Split product name into words for better matching
      const productNameWords = productName.split(/\s+/).filter(word => word.length > 0);
      
      // SCORING SYSTEM for better relevance (same as Navbar)
      
      // 1. Exact phrase match in name (highest score)
      if (productName.includes(query)) {
        score += 100;
        console.log(`SearchResults - Exact phrase match for "${product.name}": +100`);
      }
      
      // 2. All query words found in product name
      const nameWordsMatched = queryWords.filter(queryWord => 
        productNameWords.some(nameWord => nameWord.includes(queryWord))
      );
      if (nameWordsMatched.length === queryWords.length) {
        score += 80;
        console.log(`SearchResults - All words match for "${product.name}": +80`);
      } else if (nameWordsMatched.length > 0) {
        score += nameWordsMatched.length * 20; // Partial word matches
        console.log(`SearchResults - Partial words match for "${product.name}": +${nameWordsMatched.length * 20} (${nameWordsMatched.length}/${queryWords.length} words)`);
      }
      
      // 3. Individual word matching
      queryWords.forEach(queryWord => {
        // Check if any product name word starts with query word
        if (productNameWords.some(nameWord => nameWord.startsWith(queryWord))) {
          score += 30;
          console.log(`SearchResults - Word starts with "${queryWord}" in "${product.name}": +30`);
        }
        // Check if any product name word contains query word
        else if (productNameWords.some(nameWord => nameWord.includes(queryWord))) {
          score += 20;
          console.log(`SearchResults - Word contains "${queryWord}" in "${product.name}": +20`);
        }
        // Check if product name contains query word anywhere
        else if (productName.includes(queryWord)) {
          score += 15;
          console.log(`SearchResults - Name contains "${queryWord}" in "${product.name}": +15`);
        }
      });
      
      // 4. Brand matching
      if (productBrand && queryWords.some(word => productBrand.includes(word))) {
        score += 25;
        console.log(`SearchResults - Brand match for "${product.name}": +25`);
      }
      
      // 5. Category matching
      if (productCategory && queryWords.some(word => productCategory.includes(word))) {
        score += 15;
        console.log(`SearchResults - Category match for "${product.name}": +15`);
      }
      
      // 6. Description matching (lower priority)
      if (productDescription && queryWords.some(word => productDescription.includes(word))) {
        score += 5;
      }
      
      // 7. Check tags if available
      if (Array.isArray((product as any).tags)) {
        const tagsText = (product as any).tags.join(' ').toLowerCase();
        if (queryWords.some(word => tagsText.includes(word))) {
          score += 10;
        }
      }
      
      // 8. Check specifications
      if (Array.isArray((product as any).specifications)) {
        const specsText = (product as any).specifications
          .map((spec: any) => `${spec.name || ''} ${spec.value || ''}`)
          .join(' ')
          .toLowerCase();
        if (queryWords.some(word => specsText.includes(word))) {
          score += 8;
        }
      }
      
      // 9. Check features if available
      if (Array.isArray((product as any).features)) {
        const featuresText = (product as any).features.join(' ').toLowerCase();
        if (queryWords.some(word => featuresText.includes(word))) {
          score += 8;
        }
      }
      
      return { ...product, searchScore: score };
    });
    
    // Filter products with score > 0 and sort by relevance
    const filteredResults = scoredResults
      .filter(product => (product as any).searchScore > 0)
      .sort((a, b) => (b as any).searchScore - (a as any).searchScore);
    
    console.log("SearchResults - Top search results:", filteredResults.slice(0, 5).map(p => ({ 
      name: p.name, 
      score: (p as any).searchScore 
    })));
    
    return filteredResults;
  };  // Load products with API call and apply search scoring
  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        // Fetch all products from API (without search filtering, we'll do it client-side for consistency)
        const allProductsFromAPI = await fetchProducts();
        
        // Apply the same search scoring logic as Navbar if there's a search query
        let processedProducts = allProductsFromAPI;
        if (query && query.trim() !== '') {
          processedProducts = searchProducts(query, allProductsFromAPI);
          console.log("SearchResults - Applied search scoring for query:", query);
          console.log("SearchResults - Processed products count:", processedProducts.length);
          console.log(
            "SearchResults - Processed products by category:",
            processedProducts.reduce((acc, p) => {
              acc[p.category] = (acc[p.category] || 0) + 1;
              return acc;
            }, {})
          );
        }
        
        setAllProducts(processedProducts);
      } catch (error) {
        console.error("SearchResults - Error loading products:", error);
        toast.error("Failed to load products. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [query]); // Re-fetch when query changes

  // Handle product deletion
  const handleDeleteClick = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation(); // Prevent navigating to product detail
    setProductToDelete(product);
    setIsDeleteDialogOpen(true);
  };
  // Confirm product deletion
  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;

    try {
      // Get auth token
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("You must be logged in to delete products");
        return;
      }

      // Delete from API
      const response = await axios.delete(
        `/api/products/${productToDelete.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 200) {
        // Update allProducts state to remove the deleted product
        const updatedProducts = allProducts.filter(
          (p) => p.id.toString() !== productToDelete.id.toString()
        );
        setAllProducts(updatedProducts);

        // Show success toast
        toast.success(`${productToDelete.name} has been deleted successfully`);
      }

      // Close the dialog
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    } catch (error: any) {
      console.error("Error deleting product:", error);

      // Handle specific error messages
      if (error.response?.status === 401) {
        toast.error("You are not authorized to delete this product");
      } else if (error.response?.status === 404) {
        toast.error("Product not found");
      } else {
        toast.error("Failed to delete product. Please try again.");
      }

      // Close the dialog even on error
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    }
  };

  // Get all available categories from products
  const categories = Array.from(
    new Set(allProducts.map((product) => product.category))
  );
  // Handle filtering and sorting (search is now handled in loadProducts)
  useEffect(() => {
    // Scroll to top when component mounts or query changes
    window.scrollTo(0, 0);

    let results = [...allProducts];
    console.log("SearchResults - Initial results (already search-filtered):", results.length);

    // Apply category filter
    if (selectedCategories.length > 0) {
      results = results.filter(
        (product) =>
          product.category && selectedCategories.includes(product.category)
      );
      console.log("SearchResults - After category filtering:", results.length);
    }

    // Apply price range filter
    results = results.filter(
      (product) =>
        product.price >= priceRange[0] && product.price <= priceRange[1]
    );
    console.log("SearchResults - After price filtering:", results.length);

    // Apply rating filter
    if (minRating > 0) {
      results = results.filter((product) => product.rating >= minRating);
      console.log("SearchResults - After rating filtering:", results.length);
    }

    // Apply availability filter
    if (availability === "inStock") {
      results = results.filter((product) => product.inStock);
      console.log("SearchResults - After inStock filtering:", results.length);
    } else if (availability === "outOfStock") {
      results = results.filter((product) => !product.inStock);
      console.log("SearchResults - After outOfStock filtering:", results.length);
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
      case "relevance":
      default:
        // Keep the search relevance sorting (products are already sorted by searchScore)
        break;
    }    console.log("SearchResults - Final filtered results:", results.length);
    console.log(
      "SearchResults - Final results by category:",
      results.reduce((acc, p) => {
        acc[p.category] = (acc[p.category] || 0) + 1;
        return acc;
      }, {})
    );
    setFilteredResults(results);
  }, [
    selectedCategories,
    priceRange,
    minRating,
    availability,
    sortBy,
    allProducts,
  ]);

  // Handler for category selection in filters
  const handleCategoryChange = (category: string) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== category));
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
    setPriceRange([0, 10000000]);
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
          {/* <div className="flex items-center">
            <Link to="/" className="text-gray-600 hover:text-joy-red">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <span className="text-gray-900">Search Results</span>
          </div> */}

          <h1 className="text-2xl font-bold mt- mb-2">
            {query ? `Search results for "${query}"` : "All Products"}
          </h1>

          {/* <form onSubmit={handleSearch} className="flex gap-2 mb-6">
            <Input 
              name="searchQuery"
              defaultValue={query}
              placeholder="Search products..."
              className="max-w-md"
            />
            <Button type="submit">Search</Button>
          </form> */}

          <div className="flex items-center justify-between flex-wrap gap-4">            <div className="flex items-center">
              <p className="text-gray-600">
                {filteredResults.length}{" "}
                {filteredResults.length === 1 ? "result" : "results"} found
                {query ? (
                  <span className="ml-1">
                    for <span className="font-semibold text-gray-800">"{query}"</span>
                  </span>
                ) : (
                  " (showing all products)"
                )}
              </p>

              {query && filteredResults.length > 0 && (
                <div className="ml-4 flex items-center text-sm text-green-600">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                  Suggestions matched
                </div>
              )}

              {/* Active filters indicator */}
              <div className="ml-4 flex items-center gap-2">
                {selectedCategories.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    Categories: {selectedCategories.length}
                  </Badge>
                )}                {(priceRange[0] > 0 || priceRange[1] < 10000000) && (
                  <Badge variant="secondary" className="text-xs">
                    Price: ₹{priceRange[0].toLocaleString()}-₹{priceRange[1].toLocaleString()}
                  </Badge>
                )}
                {minRating > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    Rating: {minRating}+ ⭐
                  </Badge>
                )}
                {availability !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    {availability === "inStock" ? "In Stock" : "Out of Stock"}
                  </Badge>
                )}
              </div>              {(selectedCategories.length > 0 ||
                minRating > 0 ||
                availability !== "all" ||
                sortBy !== "relevance" ||
                priceRange[0] > 0 ||
                priceRange[1] < 10000000) && (
                <Button
                  variant="link"
                  className="text-ntan-red ml-4"
                  onClick={resetFilters}
                >
                  Reset Filters
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2 md:ml-auto">
              <Label htmlFor="sort" className="whitespace-nowrap">
                Sort by:
              </Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger id="sort" className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Relevance</SelectItem>
                  <SelectItem value="priceLowToHigh">
                    Price: Low to High
                  </SelectItem>
                  <SelectItem value="priceHighToLow">
                    Price: High to Low
                  </SelectItem>
                  <SelectItem value="rating">Rating</SelectItem>
                </SelectContent>
              </Select>

              <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>                <SheetTrigger asChild>
                  <Button variant="outline" className="md:hidden relative">
                    <Filter className="h-4 w-4 mr-2" />
                    Filters                    {(selectedCategories.length > 0 ||
                      minRating > 0 ||
                      availability !== "all" ||
                      priceRange[0] > 0 ||
                      priceRange[1] < 10000000) && (
                      <Badge className="absolute -top-2 -right-2 bg-ntan-red text-white text-xs min-w-[20px] h-5 rounded-full flex items-center justify-center p-0">
                        {selectedCategories.length + 
                         (minRating > 0 ? 1 : 0) + 
                         (availability !== "all" ? 1 : 0) + 
                         ((priceRange[0] > 0 || priceRange[1] < 10000000) ? 1 : 0)}
                      </Badge>
                    )}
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
                          <div
                            key={category as string}
                            className="flex items-center gap-2"
                          >
                            <Checkbox
                              id={`mobile-category-${category as string}`}
                              checked={selectedCategories.includes(
                                category as string
                              )}
                              onCheckedChange={() =>
                                handleCategoryChange(category as string)
                              }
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
                      <div className="px-2">                        <Slider
                          defaultValue={[0, 10000000]}
                          max={10000000}
                          step={1000}
                          value={priceRange}
                          onValueChange={(value) =>
                            setPriceRange(value as [number, number])
                          }
                          className="mb-6"
                        />                        <div className="flex items-center justify-between">
                          <div className="text-sm text-gray-600">
                            <span>₹{priceRange[0].toLocaleString()}</span>
                            <span className="mx-2">-</span>
                            <span>₹{priceRange[1].toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h3 className="font-medium mb-3">Rating</h3>
                      <RadioGroup
                        value={String(minRating)}
                        onValueChange={(value) => setMinRating(Number(value))}
                      >
                        {[4, 3, 2, 1, 0].map((rating) => (
                          <div
                            key={rating}
                            className="flex items-center space-x-2 mb-2"
                          >
                            <RadioGroupItem
                              value={String(rating)}
                              id={`mobile-rating-${rating}`}
                            />
                            <Label
                              htmlFor={`mobile-rating-${rating}`}
                              className="cursor-pointer"
                            >
                              {rating > 0 ? (
                                <div className="flex items-center">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`h-4 w-4 ${
                                        i < rating
                                          ? "text-yellow-400 fill-yellow-400"
                                          : "text-gray-300"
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
                      <RadioGroup
                        value={availability}
                        onValueChange={setAvailability}
                      >
                        <div className="flex items-center space-x-2 mb-2">
                          <RadioGroupItem
                            value="all"
                            id="mobile-availability-all"
                          />
                          <Label
                            htmlFor="mobile-availability-all"
                            className="cursor-pointer"
                          >
                            All
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 mb-2">
                          <RadioGroupItem
                            value="inStock"
                            id="mobile-availability-in-stock"
                          />
                          <Label
                            htmlFor="mobile-availability-in-stock"
                            className="cursor-pointer"
                          >
                            In Stock
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem
                            value="outOfStock"
                            id="mobile-availability-out-stock"
                          />
                          <Label
                            htmlFor="mobile-availability-out-stock"
                            className="cursor-pointer"
                          >
                            Out of Stock
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="mt-auto">
                      <SheetClose asChild>
                        <Button
                          className="w-full"
                          variant="outline"
                          onClick={resetFilters}
                        >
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
          <div className="hidden md:block w-64 shrink-0">            <div className="bg-white rounded-lg border p-6 space-y-6 sticky top-20">
              <h2 className="font-semibold text-lg mb-4">Filters</h2>

              {/* Categories Filter */}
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

              {/* Price Range Filter */}
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Price Range</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">                  <div className="px-2">
                    <Slider
                      defaultValue={[0, 10000000]}
                      max={10000000}
                      step={1000}
                      value={priceRange}
                      onValueChange={(value) => setPriceRange(value as [number, number])}
                      className="mb-6"
                    />
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-600">
                        <span>₹{priceRange[0].toLocaleString()}</span>
                        <span className="mx-2">-</span>
                        <span>₹{priceRange[1].toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
              
              <Separator />

              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Availability</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <RadioGroup
                    value={availability}
                    onValueChange={setAvailability}
                  >
                    <div className="flex items-center space-x-2 mb-2">
                      <RadioGroupItem value="all" id="availability-all" />
                      <Label
                        htmlFor="availability-all"
                        className="cursor-pointer"
                      >
                        All
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 mb-2">
                      <RadioGroupItem
                        value="inStock"
                        id="availability-in-stock"
                      />
                      <Label
                        htmlFor="availability-in-stock"
                        className="cursor-pointer"
                      >
                        In Stock
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem
                        value="outOfStock"
                        id="availability-out-stock"
                      />
                      <Label
                        htmlFor="availability-out-stock"
                        className="cursor-pointer"
                      >
                        Out of Stock
                      </Label>
                    </div>
                  </RadioGroup>
                </CollapsibleContent>
              </Collapsible>

              <Separator />
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex items-center justify-between w-full">
                  <h3 className="font-medium">Rating</h3>
                  <ArrowUpDown className="h-4 w-4" />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <RadioGroup
                    value={String(minRating)}
                    onValueChange={(value) => setMinRating(Number(value))}
                  >
                    {[4, 3, 2, 1, 0].map((rating) => (
                      <div
                        key={rating}
                        className="flex items-center space-x-2 mb-2"
                      >
                        <RadioGroupItem
                          value={String(rating)}
                          id={`rating-${rating}`}
                        />
                        <Label
                          htmlFor={`rating-${rating}`}
                          className="cursor-pointer"
                        >
                          {rating > 0 ? (
                            <div className="flex items-center">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 ${
                                    i < rating
                                      ? "text-yellow-400 fill-yellow-400"
                                      : "text-gray-300"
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

              <Button
                className="w-full mt-4"
                variant="outline"
                onClick={resetFilters}
              >
                Reset All Filters
              </Button>
            </div>
          </div>          {/* Search Results */}
          <div className="flex-1">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-joy-red mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  Loading products...
                </h3>
                <p className="text-gray-600 text-center">
                  {query ? `Searching for "${query}"` : "Fetching all products"}
                </p>
              </div>
            ) : filteredResults.length > 0 ? (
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
                        <h3 className="font-medium text-gray-900 mb-1">
                          {product.name}
                        </h3>
                      </div>
                      <RatingDisplay rating={product.rating} />
                      <div className="flex items-center justify-between mt-2">
                        <p className="font-semibold">
                          ₹{product.price.toFixed(2)}
                        </p>
                        <Badge
                          variant={product.inStock ? "outline" : "secondary"}
                        >
                          {product.inStock ? "In Stock" : "Out of Stock"}
                        </Badge>
                      </div>
                      <Badge variant="outline" className="mt-2">
                        {product.category}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="bg-gray-100 rounded-full p-6 mb-4">
                  <Filter className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  No results found
                </h3>
                <p className="text-gray-600 text-center max-w-md">
                  {query
                    ? "We couldn't find any products matching your search criteria. Try adjusting your filters or search for something else."
                    : "No products have been added by the admin yet. Products added by the admin will appear here."}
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
              Are you sure you want to delete{" "}
              <strong>{productToDelete?.name}</strong>? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start space-x-2 bg-amber-50 p-3 rounded-md border border-amber-200">
            <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-700">
              Permanently deleting this product will remove it from all areas of
              the system, including any active carts that contain it.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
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
