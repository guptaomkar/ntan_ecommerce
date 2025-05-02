import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";
import { wishlistAPI } from "@/lib/api/apiService";
import { useAuth } from "@/contexts/AuthContext";

type Product = {
  id: string | number;
  name: string;
  price: number;
  image: string;
  category?: string;
  description?: string;
  [key: string]: any;
};

interface WishlistContextType {
  wishlistItems: Product[];
  addToWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string | number) => void;
  isInWishlist: (productId: string | number) => boolean;
  clearWishlist: () => void;
  loading: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const { isLoggedIn } = useAuth();

  // Load wishlist from API when user logs in
  useEffect(() => {
    if (isLoggedIn) {
      fetchWishlist();
    } else {
      // User is not logged in, clear wishlist
      setWishlistItems([]);
    }
  }, [isLoggedIn]);

  // Fetch wishlist from API
  const fetchWishlist = async () => {
    if (!isLoggedIn) return;
    
    setLoading(true);
    try {
      const response = await wishlistAPI.getWishlist();
      
      if (response.data) {
        // Transform API response to match our Product type
        const apiWishlist: Product[] = response.data.map((item: any) => ({
          id: item.product?._id || item.product?.id || item.productId,
          name: item.product?.name || "Product Name",
          price: item.product?.price || 0,
          image: item.product?.image || item.product?.images?.[0] || "https://via.placeholder.com/300",
          category: item.product?.category,
          description: item.product?.description,
        }));
        
        setWishlistItems(apiWishlist);
      }
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      
      // If API fails, try to get from localStorage as fallback
      const storedWishlist = localStorage.getItem("userWishlist");
      if (storedWishlist) {
        try {
          const parsedWishlist = JSON.parse(storedWishlist);
          setWishlistItems(parsedWishlist);
          console.log("Using localStorage wishlist as fallback");
        } catch (parseError) {
          console.error("Failed to parse wishlist from localStorage:", parseError);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const addToWishlist = async (product: Product) => {
    if (!isLoggedIn) {
      return;
    }

    // First check if product is already in wishlist
    if (isInWishlist(product.id)) {
      toast.info(`${product.name} is already in your wishlist`);
      return;
    }
    
    try {
      // Optimistically update UI
      setWishlistItems(prev => [...prev, product]);
      
      // Call API to add product to wishlist
      await wishlistAPI.addToWishlist(product.id);
      
      toast.success(`${product.name} added to wishlist`);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      
      // Revert optimistic update if API call fails
      setWishlistItems(prev => 
        prev.filter(item => item.id.toString() !== product.id.toString())
      );
    }
  };

  const removeFromWishlist = async (productId: string | number) => {
    if (!isLoggedIn) return;
    
    const product = wishlistItems.find(item => item.id.toString() === productId.toString());
    if (!product) return;
    
    try {
      // Optimistically update UI
      setWishlistItems(prev => 
        prev.filter(item => item.id.toString() !== productId.toString())
      );
      
      // Call API to remove from wishlist
      await wishlistAPI.removeFromWishlist(productId);
      
      toast.success(`${product.name} removed from wishlist`);
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      
      // Revert optimistic update if API call fails
      if (product) {
        setWishlistItems(prev => [...prev, product]);
      }
    }
  };

  const isInWishlist = (productId: string | number) => {
    return wishlistItems.some(item => item.id.toString() === productId.toString());
  };

  const clearWishlist = async () => {
    if (!isLoggedIn) return;
    
    try {
      // Store current items in case we need to restore
      const currentItems = [...wishlistItems];
      
      // Optimistically update UI
      setWishlistItems([]);
      
      // We need to remove items one by one since there's no bulk delete endpoint
      const removePromises = currentItems.map(item => 
        wishlistAPI.removeFromWishlist(item.id)
      );
      
      await Promise.all(removePromises);
      
      toast.success("Wishlist cleared successfully");
    } catch (error) {
      console.error("Error clearing wishlist:", error);
      
      // Attempt to refresh from server
      fetchWishlist();
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        clearWishlist,
        loading
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
};