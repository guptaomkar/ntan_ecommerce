import { useState, useEffect } from "react";
import ProductCard from "./ProductCard";
import { useCart } from "@/hooks/use-cart";

// Define the Product interface to match what's expected
export interface Product {
  id: string | number;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: string;
  isSale?: boolean;
  isNew?: boolean;
  rating: number;
  inStock?: boolean;
}

const FeaturedProducts = () => {
  const [activeTab, setActiveTab] = useState<string>("all");
  const [products, setProducts] = useState<Product[]>([]);
  const { addToCart } = useCart();
  
  // Load admin-added products from localStorage
  useEffect(() => {
    // Try to load products from localStorage
    const productsDataString = localStorage.getItem("productsData");
    
    if (productsDataString) {
      try {
        const loadedProducts = JSON.parse(productsDataString);
        
        if (Array.isArray(loadedProducts) && loadedProducts.length > 0) {
          console.log("Loaded admin products for featured section:", loadedProducts);
          setProducts(loadedProducts);
        } else {
          console.log("No admin products found in localStorage");
          setProducts([]);
        }
      } catch (error) {
        console.error("Error loading admin products from localStorage:", error);
        setProducts([]);
      }
    } else {
      console.log("No products found in localStorage");
      setProducts([]);
    }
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
  
  return (
    <section className="py-16 px-4 bg-gray-50">
      <div className="container mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold mb-4">Featured Products</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Discover our carefully selected products that combine quality, style, and affordability.
          </p>
        </div>
        
        {/* Filter Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-2 rounded-full font-medium transition-all duration-200 ${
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
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard 
                key={product.id} 
                product={product}
                onAddToCart={addToCart}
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
