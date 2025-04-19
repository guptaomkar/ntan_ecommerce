import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";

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
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Load wishlist from localStorage when component mounts
  useEffect(() => {
    const storedLoginStatus = localStorage.getItem("isLoggedIn") === "true";
    setIsLoggedIn(storedLoginStatus);

    if (storedLoginStatus) {
      const storedWishlist = localStorage.getItem("userWishlist");
      if (storedWishlist) {
        try {
          const parsedWishlist = JSON.parse(storedWishlist);
          setWishlistItems(parsedWishlist);
        } catch (error) {
          console.error("Failed to parse wishlist from localStorage:", error);
          localStorage.setItem("userWishlist", JSON.stringify([]));
        }
      } else {
        localStorage.setItem("userWishlist", JSON.stringify([]));
      }
    }
  }, []);

  // Listen for login/logout events
  useEffect(() => {
    const handleStorageChange = () => {
      const loginStatus = localStorage.getItem("isLoggedIn") === "true";
      setIsLoggedIn(loginStatus);

      if (loginStatus) {
        const storedWishlist = localStorage.getItem("userWishlist");
        if (storedWishlist) {
          try {
            const parsedWishlist = JSON.parse(storedWishlist);
            setWishlistItems(parsedWishlist);
          } catch (error) {
            console.error("Failed to parse wishlist from localStorage:", error);
          }
        }
      } else {
        // User logged out, clear wishlist
        setWishlistItems([]);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Save wishlist to localStorage whenever it changes
  useEffect(() => {
    if (isLoggedIn) {
      localStorage.setItem("userWishlist", JSON.stringify(wishlistItems));
    }
  }, [wishlistItems, isLoggedIn]);

  const addToWishlist = (product: Product) => {
    if (!isLoggedIn) {
      toast.error("Please log in to add items to your wishlist");
      return;
    }

    if (!isInWishlist(product.id)) {
      setWishlistItems((prev) => [...prev, product]);
      toast.success(`${product.name} added to wishlist`);
    }
  };

  const removeFromWishlist = (productId: string | number) => {
    if (!isLoggedIn) {
      return;
    }

    const product = wishlistItems.find(item => item.id.toString() === productId.toString());
    setWishlistItems((prev) => 
      prev.filter((item) => item.id.toString() !== productId.toString())
    );
    
    if (product) {
      toast.success(`${product.name} removed from wishlist`);
    }
  };

  const isInWishlist = (productId: string | number) => {
    return wishlistItems.some((item) => item.id.toString() === productId.toString());
  };

  const clearWishlist = () => {
    setWishlistItems([]);
    localStorage.setItem("userWishlist", JSON.stringify([]));
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        clearWishlist,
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