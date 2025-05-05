import React, { createContext, useContext, useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cartAPI } from "@/lib/api/cartService";
import axios from "axios";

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
  id: string;         // This will be the cart item's _id from MongoDB
  productId: string | number;  // Product ID for stock checking
  name: string;
  price: number;
  quantity: number;
  image: string;
  category?: string;
  description?: string;
  rating?: number;
  stock?: number;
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
  const fetchCartFromServer = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await cartAPI.getUserCart();
      
      if (response.data && Array.isArray(response.data)) {
        // Transform server response to match our CartItem structure
        const serverCartItems: CartItem[] = response.data.map((item: any) => {
          // If productDetails is missing, try to use product data directly or create default values
          // We need to preserve the cart item's _id for update/delete operations
          const cartItemId = item._id || 'unknown';
          const productId = item.product ? (typeof item.product === 'object' ? item.product._id : item.product) : 'unknown';
          const name = item.productDetails?.name || (item.product?.name) || 'Product not available';
          const price = item.productDetails?.price || (item.product?.price) || 0;
          const image = item.productDetails?.image || (item.product?.image) || 'https://via.placeholder.com/300';
          const category = item.productDetails?.category || (item.product?.category) || '';
          
          console.log('Cart item loaded:', {
            cartItemId,
            productId,
            name,
            quantity: item.quantity
          });
          
          return {
            id: cartItemId,   // Using the cart item _id for operations
            productId: productId, // Store product ID separately
            name: name,
            price: price,
            image: image,
            category: category,
            quantity: item.quantity || 1,
            // Add other required properties from Product
            description: '',
            rating: 0,
            stock: 99, // We'll check actual stock when needed
          };
        });
        
        setCartItems(serverCartItems);
      }
    } catch (error) {
      console.error("Error fetching cart from server:", error);
      throw error; // Re-throw the error so it can be caught by callers
    } finally {
      setIsLoading(false);
    }
  };
  
  // Check if product has sufficient stock
  const isStockAvailable = async (cartItemIdOrProductId: number | string, quantity: number): Promise<boolean> => {
    try {
      // First determine if we're checking a cart item ID or a product ID
      let productId = cartItemIdOrProductId;
      
      // Check if this is a cart item ID
      const cartItem = cartItems.find(item => item.id.toString() === cartItemIdOrProductId.toString());
      if (cartItem) {
        // If it is a cart item, use its productId
        productId = cartItem.productId;
        console.log('Using product ID from cart item:', productId);
      } else {
        console.log('Using direct product ID for stock check:', productId);
      }
      
      // If we already have the product in cart, we need to check with the existing quantity
      const existingItem = cartItems.find(item => item.productId?.toString() === productId.toString());
      const existingQuantity = existingItem ? existingItem.quantity : 0;
      
      // First check if we've already fetched this product's stock
      if (productStock[productId.toString()]) {
        return productStock[productId.toString()] >= (quantity + existingQuantity);
      }
      
      // Get latest product data to check stock
      console.log('Fetching stock for product ID:', productId);
      const response = await axios.get(`/api/products/${productId}`);
      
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
  const addToCart = async (product: Product, quantity: number = 1): Promise<void> => {
    if (!isLoggedIn) {
      toast.error("Please login to add items to cart");
      throw new Error("User not logged in");
    }
    
    // Check if product has sufficient stock
    const hasStock = await isStockAvailable(product.id, quantity);
    if (!hasStock) {
      toast.error("Not enough stock available");
      throw new Error("Insufficient stock");
    }
    
    try {
      console.log('Adding product to cart:', {
        productId: product.id,
        quantity,
        color: (product as any).selectedColor,
        size: (product as any).selectedSize
      });
      
      // Add to cart on server first
      await cartAPI.addToCart(
        product.id, 
        quantity, 
        (product as any).selectedColor, 
        (product as any).selectedSize
      );
      
      // Update local state based on server response
      await fetchCartFromServer();
      
      toast.success(`${product.name} added to cart`);
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Failed to add product to cart");
      throw error; // Re-throw the error so it can be caught by callers
    }
  };

  // Remove product from cart
  const removeFromCart = async (cartItemId: string | number) => {
    if (!isLoggedIn) return;
    
    try {
      console.log('Removing item from cart with ID:', cartItemId);
      await cartAPI.removeFromCart(cartItemId);
      
      // Update local state
      fetchCartFromServer();
      
      toast.success("Item removed from cart");
    } catch (error) {
      console.error("Error removing from cart:", error);
      toast.error("Could not remove item from cart");
    }
  };

  // Update product quantity in cart
  const updateQuantity = async (cartItemId: string | number, quantity: number) => {
    if (!isLoggedIn) return;
    
    if (quantity < 1) {
      removeFromCart(cartItemId);
      return;
    }
    
    // Find the cart item to get its product ID
    const cartItem = cartItems.find(item => item.id.toString() === cartItemId.toString());
    if (!cartItem) {
      console.error('Cart item not found:', cartItemId);
      toast.error("Could not find item in cart");
      return;
    }
    
    // Only check stock availability when increasing quantity
    if (quantity > cartItem.quantity) {
      // Check if product has sufficient stock using the product ID
      if (!await isStockAvailable(cartItem.productId, quantity)) {
        toast.error("Not enough stock available");
        return;
      }
    }
    
    try {
      console.log('Updating quantity for cart item ID:', cartItemId, 'to', quantity);
      await cartAPI.updateQuantity(cartItemId, quantity);
      
      // Update local state based on server response
      fetchCartFromServer();
    } catch (error) {
      console.error("Error updating cart:", error);
      toast.error("Could not update cart");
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
