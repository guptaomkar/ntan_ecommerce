import { useParams } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard, { Product } from "@/components/ProductCard";
import { toast } from "sonner";
import { useCart } from "@/hooks/use-cart";
import { useCategories } from "@/contexts/CategoryContext";
import { useEffect, useState } from "react";

const CategoryPage = () => {
  const { categoryId = '' } = useParams<{ categoryId: string }>();
  const { addToCart } = useCart();
  const { categories } = useCategories();
  const [products, setProducts] = useState<Product[]>([]);
  
  const currentCategory = categories.find(cat => 
    cat.id.toLowerCase() === categoryId.toLowerCase()
  );
  
  const categoryName = currentCategory?.name || 'Products';
  
  // Load admin-added products from localStorage
  useEffect(() => {
    // Get admin-added products from localStorage
    const productsDataString = localStorage.getItem("productsData");
    
    if (productsDataString) {
      try {
        const allProducts = JSON.parse(productsDataString);
        
        // Filter products by the current category
        const categoryProducts = allProducts.filter((product: Product) => 
          product.category?.toLowerCase() === categoryName.toLowerCase()
        );
        
        console.log(`Found ${categoryProducts.length} products for category: ${categoryName}`);
        setProducts(categoryProducts);
      } catch (error) {
        console.error("Error parsing products data:", error);
        setProducts([]);
      }
    } else {
      console.log("No admin-added products found in localStorage");
      setProducts([]);
    }
  }, [categoryId, categoryName]);
  
  const handleAddToCart = (product: Product) => {
    addToCart(product);
  };
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow py-10">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl font-bold mb-8">{categoryName}</h1>
          
          {products.length === 0 ? (
            <div className="text-center py-12">
              <h2 className="text-xl font-medium text-gray-500">No products found in this category.</h2>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <div key={product.id} className="h-full">
                  <ProductCard product={product} />
                  <div className="mt-3">
                    <Button 
                      onClick={() => handleAddToCart(product)} 
                      className="w-full bg-joy-red hover:bg-joy-red/90 flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Add to Cart
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CategoryPage;
