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
import axios from "axios";

const CategoryPage = () => {
  const { categoryId = '' } = useParams<{ categoryId: string }>();
  const { addToCart } = useCart();
  const { categories, refreshCategories } = useCategories();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  const currentCategory = categories.find(cat => 
    cat.id === categoryId || 
    cat.id.toLowerCase() === categoryId.toLowerCase() || 
    cat.name.toLowerCase() === categoryId.toLowerCase() ||
    categoryId.toLowerCase().includes(cat.name.toLowerCase())
  );
  
  const categoryName = currentCategory?.name || categoryId;
  
  // Refresh categories when component mounts, but don't do this on every render
  useEffect(() => {
    // Only refresh categories once when component mounts
    const loadCategories = async () => {
      await refreshCategories();
    };
    
    loadCategories();
    // Empty dependency array ensures this only runs once on mount
  }, []);
  
  // Load products for this category
  useEffect(() => {
    const fetchCategoryProducts = async () => {
      setLoading(true);
      
      try {
        // First try to get products from the API using the category ID
        let categoryParam = currentCategory?.id || categoryName;
        let foundProducts = false;
        
        console.log(`Fetching products for category: ${categoryParam}`);
        let response = await axios.get(`/api/products/category/${categoryParam}`);
        
        // If no products found with ID and we have a currentCategory, try with name
        if ((!response.data?.products || response.data.products.length === 0) && currentCategory?.name) {
          console.log(`No products found with ID, trying with name: ${currentCategory.name}`);
          response = await axios.get(`/api/products/category/${encodeURIComponent(currentCategory.name)}`);
        }
        
        if (response.data && response.data.products && response.data.products.length > 0) {
          console.log(`Found ${response.data.products.length} products for category: ${categoryParam} from API`);
          
          // Ensure each product has an id property with the MongoDB _id
          const productsWithId = response.data.products.map((product) => ({
            ...product,
            id: product._id || product.id
          }));
          
          setProducts(productsWithId);
          foundProducts = true;
        }
        
        // If no products found from API, fall back to localStorage
        if (!foundProducts) {
          console.log("No products found from API, checking localStorage");
          const productsDataString = localStorage.getItem("productsData");
          
          if (productsDataString) {
            const allProducts = JSON.parse(productsDataString);
            
            // Filter products by the current category - check all possible ways
            const categoryProducts = allProducts.filter((product: Product) => {
              // Check multiple ways a product could be associated with this category
              return (
                // Check by category name (case insensitive)
                (product.category && product.category.toLowerCase() === categoryName.toLowerCase()) ||
                // Check by category ID 
                (product.categoryId && (
                  product.categoryId === currentCategory?.id ||
                  (typeof product.categoryId === 'string' && typeof currentCategory?.id === 'string' &&
                  product.categoryId.toLowerCase() === currentCategory.id.toLowerCase())
                )) ||
                // Check by category name in tags
                (product.tags && product.tags.some(tag => 
                  tag.toLowerCase() === categoryName.toLowerCase()
                ))
              );
            });
            
            console.log(`Found ${categoryProducts.length} products for category: ${categoryName} from localStorage`);
            setProducts(categoryProducts);
          } else {
            console.log("No products found for this category in localStorage");
            setProducts([]);
          }
        }
      } catch (error) {
        console.error("Error fetching category products:", error);
        
        // Fall back to localStorage on API error
        const productsDataString = localStorage.getItem("productsData");
        
        if (productsDataString) {
          const allProducts = JSON.parse(productsDataString);
          
          // Filter products by the current category - check all possible ways
          const categoryProducts = allProducts.filter((product: Product) => {
            // Check multiple ways a product could be associated with this category
            return (
              // Check by category name (case insensitive)
              (product.category && product.category.toLowerCase() === categoryName.toLowerCase()) ||
              // Check by category ID (with null check)
              (product.categoryId && (
                product.categoryId === currentCategory?.id ||
                (typeof product.categoryId === 'string' && typeof currentCategory?.id === 'string' &&
                product.categoryId.toLowerCase() === currentCategory.id.toLowerCase())
              )) ||
              // Check by category name in tags
              (product.tags && product.tags.some(tag => 
                tag.toLowerCase() === categoryName.toLowerCase()
              ))
            );
          });
          
          console.log(`Found ${categoryProducts.length} products for category: ${categoryName} from localStorage`);
          setProducts(categoryProducts);
        } else {
          console.log("No products data in localStorage");
          setProducts([]);
        }
      } finally {
        setLoading(false);
      }
    };
    
    if (categoryName) {
      fetchCategoryProducts();
    }
  }, [categoryId, categoryName, currentCategory]);
  
  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
    toast.success(`${product.name} added to cart!`, {
      duration: 2000
    });
  };
  
  if (!currentCategory) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 container mx-auto px-4 py-8">
          <h1 className="text-2xl font-bold mb-8">Category Not Found</h1>
          <p>The category you are looking for does not exist.</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* Category Banner */}
      {/* <div 
        className="w-full h-[300px] bg-cover bg-center"
        style={{ backgroundImage: `url(${currentCategory.bannerImage})` }}
      >
        <div className="w-full h-full flex items-center justify-center bg-black/40">
          <h1 className="text-4xl font-bold text-white">{categoryName}</h1>
        </div>
      </div> */}
      
      <div className="container mx-auto px-4 py-8 flex-1">
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : products.length > 0 ? (
          <>
            <h2 className="text-2xl font-semibold mb-6">
              {products.length} {products.length === 1 ? 'Product' : 'Products'} in {categoryName}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
              {products.map((product) => (
                <div key={product.id} className="flex flex-col h-full mb-4">
                  <ProductCard product={product} />
                  <Button 
                    className="w-full mt-2" 
                    onClick={() => handleAddToCart(product)}
                  >
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    Add to Cart
                  </Button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <h2 className="text-2xl font-medium mb-2">No Products Found</h2>
            <p className="text-muted-foreground">
              There are currently no products in this category.
            </p>
          </div>
        )}
      </div>
      
      <Footer />
    </div>
  );
};

export default CategoryPage;
