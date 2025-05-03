import React, { createContext, useContext, useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cartAPI } from "@/lib/api/cartService";
import { productAPI } from "@/lib/api/apiService";

// Define Product interface properly
interface Product {
  id: string | number;
  name: string;
  price: number;
  image: string;
  description: string;
  rating: number;
  stock: number;
  category?: string;
  selectedColor?: string;
  selectedSize?: string;
}

interface CartItem {
  id: string;
  productId: string | number;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: any, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  clearCart: () => void;
  isStockAvailable: (productId: string | number, quantity: number) => Promise<boolean>;
  totalItems: number;
  cartTotal: number;
  checkout: () => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [productStock, setProductStock] = useState<Record<string, number>>({});
  const { isLoggedIn } = useAuth();
  
  // Calculate total items and cart total
  const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  
  // Fetch cart from server when user logs in
  useEffect(() => {
    if (isLoggedIn) {
      fetchCartFromServer();
    } else {
      // If user is not logged in, clear cart state
      setCartItems([]);
    }
  }, [isLoggedIn]);
  
  // Fetch cart from API
  const fetchCartFromServer = async () => {
    setIsLoading(true);
    try {
      const response = await cartAPI.getUserCart();
      
      if (response.data && Array.isArray(response.data)) {
        // Transform server response to match our CartItem structure
        const serverCartItems: CartItem[] = response.data.map((item: any) => ({
          id: item.product || item.productDetails.id,
          name: item.productDetails.name,
          price: item.productDetails.price,
          image: item.productDetails.image,
          category: item.productDetails.category,
          quantity: item.quantity,
          // Add other required properties from Product
          description: '',
          rating: 0,
          stock: 99, // We'll check actual stock when needed
        }));
        
        setCartItems(serverCartItems);
      }
    } catch (error) {
      console.error("Error fetching cart from server:", error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Check if product has sufficient stock
  const isStockAvailable = async (productId: number | string, quantity: number): Promise<boolean> => {
    // If we already have the product in cart, we need to check with the existing quantity
    const existingItem = cartItems.find(item => item.id.toString() === productId.toString());
    const existingQuantity = existingItem ? existingItem.quantity : 0;
    
    // First check if we've already fetched this product's stock
    if (productStock[productId.toString()]) {
      return productStock[productId.toString()] >= (quantity + existingQuantity);
    }
    
    try {
      // Get latest product data to check stock
      const response = await productAPI.getProductById(productId);
      
      if (response.data) {
        const product = response.data;
        
        // Cache the stock information
        setProductStock(prev => ({
          ...prev,
          [productId.toString()]: product.stock
        }));
        
        return product.stock >= (quantity + existingQuantity);
      }
    } catch (error) {
      console.error("Error fetching product stock:", error);
    }
    
    return true; // Default to true if we can't verify stock
  };

  // Add product to cart
  const addToCart = async (product: Product, quantity: number = 1) => {
    if (!isLoggedIn) {
      return;
    }
    
    // Check if product has sufficient stock
    if (!await isStockAvailable(product.id, quantity)) {
      return;
    }
    
    try {
      // Add to cart on server first
      await cartAPI.addToCart(
        product.id, 
        quantity, 
        (product as any).selectedColor, 
        (product as any).selectedSize
      );
      
      // Update local state based on server response
      fetchCartFromServer();
      
      toast.success(`${product.name} added to cart`);
    } catch (error) {
      console.error("Error adding to cart:", error);
    }
  };

  // Remove product from cart
  const removeFromCart = async (productId: string | number) => {
    if (!isLoggedIn) return;
    
    try {
      await cartAPI.removeFromCart(productId);
      
      // Update local state
      fetchCartFromServer();
      
      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing from cart:", error);
    }
  };

  // Update product quantity in cart
  const updateQuantity = async (productId: string | number, quantity: number) => {
    if (!isLoggedIn) return;
    
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    
    // Check if product has sufficient stock
    if (!await isStockAvailable(productId, quantity)) {
      return;
    }
    
    try {
      await cartAPI.updateQuantity(productId, quantity);
      
      // Update local state based on server response
      fetchCartFromServer();
    } catch (error) {
      console.error("Error updating cart:", error);
    }
  };

  // Clear the cart
  const clearCart = async () => {
    if (!isLoggedIn) return;
    
    try {
      await cartAPI.clearCart();
      
      // Update local state
      setCartItems([]);
    } catch (error) {
      console.error("Error clearing cart:", error);
    }
  };

  // Process checkout
  const checkout = () => {
    if (!isLoggedIn) {
      return false;
    }
    
    if (cartItems.length === 0) {
      return false;
    }
    
    // In a real implementation, we would redirect to a checkout page
    // For now, we'll just clear the cart
    clearCart();
    toast.success("Order placed successfully!");
    return true;
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        cartTotal,
        checkout,
        isStockAvailable
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
