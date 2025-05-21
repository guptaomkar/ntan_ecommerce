import { useState, useEffect } from "react";
import ProductCard from "./ProductCard";
import { useCart } from "@/hooks/use-cart";
import axios from "axios";

// Define the Product interface to match what's expected
export interface Product {
  id: string | number;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: string;
  categoryId?: string;
  tags?: string[];
  isSale?: boolean;
  isNew?: boolean;
  rating: number;
  inStock?: boolean;
}

const FeaturedProducts = () => {
  const [activeTab, setActiveTab] = useState<string>("all");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { addToCart } = useCart();
  
  // Fetch products from MongoDB through API
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        // Get first page with 20 products
        const response = await axios.get('/api/products?page=1&pageSize=20');
        
        if (response.data && response.data.products) {
          // Transform the API response to match our Product interface
          const apiProducts: Product[] = response.data.products.map((product: any) => ({
            id: product._id || product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.image || product.images?.[0] || "https://via.placeholder.com/300",
            category: product.category,
            categoryId: product.categoryId,
            tags: product.tags,
            isSale: product.price < (product.originalPrice || product.price * 1.2),
            isNew: new Date(product.createdAt).getTime() > new Date().getTime() - 30 * 24 * 60 * 60 * 1000, // 30 days
            rating: product.rating || product.avgRating || Math.floor(Math.random() * 2) + 3, // Random rating 3-5 if not provided
            inStock: product.countInStock > 0 || product.stock > 0,
          }));
          
          setProducts(apiProducts);
        }
      } catch (err) {
        console.error("Error fetching products:", err);
        setError("Failed to load products");
        
        // If API fails, try to get products from localStorage as fallback
        const productsDataString = localStorage.getItem("productsData");
        if (productsDataString) {
          try {
            const localProducts = JSON.parse(productsDataString);
            if (Array.isArray(localProducts) && localProducts.length > 0) {
              console.log("Using localStorage products as fallback");
              setProducts(localProducts);
            }
          } catch (localError) {
            console.error("Error loading fallback products:", localError);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchProducts();
  }, []);
  
  const tabs = [
    { id: "all", label: "All Products" },
    { id: "new", label: "New Arrivals" },
    { id: "sale", label: "On Sale" },
    { id: "trending", label: "Trending" },
  ];
  
  const filteredProducts = products.filter(product => {
    if (activeTab === "all") return true;
    if (activeTab === "new") return product.isNew;
    if (activeTab === "sale") return product.isSale;
    // For "trending", we're using products with highest rating as a proxy
    if (activeTab === "trending") return product.rating >= 4.5;
    return true;
  });
  
  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
  };
  
  return (
    <section className="py-10 sm:py-16 px-4 bg-gray-50">
      <div className="container mx-auto">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold mb-2 sm:mb-4">Featured Products</h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base">
            Discover our carefully selected products that combine quality, style, and affordability.
          </p>
        </div>
        
        {/* Filter Tabs */}
        <div className="flex flex-wrap justify-center gap-1 sm:gap-2 mb-6 sm:mb-10">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 sm:px-6 py-1.5 sm:py-2 rounded-full text-sm sm:text-base font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-joy-red text-white shadow-md"
                  : "bg-white text-gray-600 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        
        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading products...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-500">{error}</p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard 
                key={product.id} 
                product={product}
                onAddToCart={handleAddToCart} 
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No products available in this category.</p>
            <p className="text-gray-500 mt-2">Admin can add products through the dashboard.</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedProducts;
