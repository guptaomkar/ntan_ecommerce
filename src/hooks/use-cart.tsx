import { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { Product } from '@/components/ProductCard';
import { toast } from 'sonner';

export type CartItem = Product & { quantity: number };

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: number | string) => void;
  updateQuantity: (productId: number | string, quantity: number) => void;
  clearCart: () => void;
  checkout: () => boolean;
  isStockAvailable: (productId: number | string, requestedQuantity?: number) => boolean;
  totalItems: number;
  cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Load cart from localStorage on initial render
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (error) {
        console.error('Failed to parse cart from localStorage', error);
      }
    }
  }, []);

  // Save to localStorage whenever cart changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Check product stock in localStorage
  const getProductStock = (productId: number | string): number => {
    try {
      const productsDataString = localStorage.getItem("productsData");
      if (productsDataString) {
        const productsData = JSON.parse(productsDataString);
        const product = productsData.find((p: any) => p.id.toString() === productId.toString());
        return product?.stock || 0;
      }
    } catch (error) {
      console.error("Error checking product stock:", error);
    }
    return 0;
  };

  // Check if requested quantity is available in stock
  const isStockAvailable = (productId: number | string, requestedQuantity?: number): boolean => {
    const currentStock = getProductStock(productId);
    const cartItem = cartItems.find(item => item.id.toString() === productId.toString());
    const inCartQuantity = cartItem ? cartItem.quantity : 0;
    
    // If requestedQuantity is provided, check if that specific quantity is available
    // Otherwise, check if there's stock available for one more unit
    const quantityToCheck = requestedQuantity !== undefined ? requestedQuantity : inCartQuantity + 1;
    
    return currentStock >= quantityToCheck;
  };

  // Update product stock in localStorage
  const updateProductStock = (productId: number | string, quantityPurchased: number) => {
    try {
      // Update productsData
      const productsDataString = localStorage.getItem("productsData");
      if (productsDataString) {
        const productsData = JSON.parse(productsDataString);
        const updatedProducts = productsData.map((product: any) => {
          if (product.id.toString() === productId.toString()) {
            return {
              ...product,
              stock: Math.max(0, product.stock - quantityPurchased)
            };
          }
          return product;
        });
        
        localStorage.setItem("productsData", JSON.stringify(updatedProducts));
      }
      
      // Update products by category
      const productsString = localStorage.getItem("products");
      if (productsString) {
        const products = JSON.parse(productsString);
        
        // Iterate through all categories
        Object.keys(products).forEach(category => {
          const categoryProducts = products[category];
          const updatedCategoryProducts = categoryProducts.map((product: any) => {
            if (product.id.toString() === productId.toString()) {
              return {
                ...product,
                stock: Math.max(0, product.stock - quantityPurchased),
                inStock: (product.stock - quantityPurchased) > 0
              };
            }
            return product;
          });
          
          products[category] = updatedCategoryProducts;
        });
        
        localStorage.setItem("products", JSON.stringify(products));
      }
    } catch (error) {
      console.error("Error updating product stock:", error);
    }
  };

  const addToCart = (product: Product) => {
    // Check if stock is available before adding to cart
    if (!isStockAvailable(product.id)) {
      toast.error(`Sorry, ${product.name} is out of stock`);
      return;
    }
    
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id.toString() === product.id.toString());
      
      if (existingItem) {
        // If product already exists in cart, increase quantity
        toast.success(`Added another ${product.name} to your cart`);
        return prevItems.map(item => 
          item.id.toString() === product.id.toString() 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      } else {
        // If product is new to cart, add it with quantity 1
        toast.success(`${product.name} added to your cart`);
        return [...prevItems, { ...product, quantity: 1 }];
      }
    });
  };

  const removeFromCart = (productId: number | string) => {
    setCartItems(prevItems => {
      const itemToRemove = prevItems.find(item => item.id.toString() === productId.toString());
      if (itemToRemove) {
        toast.info(`${itemToRemove.name} removed from your cart`);
      }
      return prevItems.filter(item => item.id.toString() !== productId.toString());
    });
  };

  const updateQuantity = (productId: number | string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    
    // Check if requested quantity is available in stock
    if (!isStockAvailable(productId, quantity)) {
      toast.error("Sorry, not enough stock available");
      return;
    }

    setCartItems(prevItems => 
      prevItems.map(item => 
        item.id.toString() === productId.toString() 
          ? { ...item, quantity } 
          : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    toast.info('Your cart has been cleared');
  };
  
  // Process checkout by updating stock for all items in cart
  const checkout = (): boolean => {
    // Check if all items have sufficient stock
    const insufficientStockItems = cartItems.filter(
      item => !isStockAvailable(item.id, item.quantity)
    );
    
    if (insufficientStockItems.length > 0) {
      toast.error(`Some items are no longer in stock: ${insufficientStockItems.map(item => item.name).join(', ')}`);
      return false;
    }
    
    // Update stock for all items
    cartItems.forEach(item => {
      updateProductStock(item.id, item.quantity);
    });
    
    // Clear the cart after successful checkout
    clearCart();
    toast.success('Checkout completed successfully! Thank you for your purchase.');
    return true;
  };

  // Calculate total number of items
  const totalItems = cartItems.reduce(
    (total, item) => total + item.quantity, 
    0
  );

  // Calculate total cost
  const cartTotal = cartItems.reduce(
    (total, item) => total + (item.price * item.quantity), 
    0
  );

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    checkout,
    isStockAvailable,
    totalItems,
    cartTotal
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
