import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CategorySlider from "@/components/CategorySlider";
import FeaturedProducts from "@/components/FeaturedProducts";
import PromoSection from "@/components/PromoSection";
import Newsletter from "@/components/Newsletter";
import CategoryProducts from "@/components/CategoryProducts";
import { RoleIndicator } from "@/components/RoleIndicator";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/use-cart";
import { useCategories } from "@/contexts/CategoryContext";
import { Product } from "@/components/ProductCard";

const Index = () => {
  const { addToCart } = useCart();
  const { categories } = useCategories();
  const { isLoggedIn } = useAuth();
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  
  useEffect(() => {
    // Only load admin-added products from localStorage
    const productsDataString = localStorage.getItem("productsData");
    const userAddedProducts = productsDataString ? JSON.parse(productsDataString) : [];
    setAdminProducts(userAddedProducts);
  }, []);
  
  const productsByCategory = categories.reduce((acc, category) => {
    // Filter products by matching the category name, ID or tags
    acc[category.id] = adminProducts.filter(
      product => (
        // Match by category name (case-insensitive)
        (product.category && product.category.toLowerCase() === category.name.toLowerCase()) || 
        // Match by category ID
        (product.categoryId && product.categoryId === category.id) ||
        // Match by tags containing category name (case-insensitive)
        (product.tags && product.tags.some(tag => 
          tag.toLowerCase() === category.name.toLowerCase())
        )
      )
    );
    return acc;
  }, {} as Record<string, Product[]>);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow">
        {isLoggedIn && <div className="container mx-auto px-4 pt-4"><RoleIndicator requiredRole="user" /></div>}
        <CategorySlider />
        <FeaturedProducts />
        <PromoSection />
        
        {categories.map((category) => {
          // Only render category section if it has products
          const categoryProducts = productsByCategory[category.id] || [];
          if (categoryProducts.length === 0) return null;
          
          return (
            <CategoryProducts 
              key={category.id}
              title={category.name} 
              categoryPath={category.path}
              products={categoryProducts}
              onAddToCart={addToCart}
            />
          );
        })}
        
        <Newsletter />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
