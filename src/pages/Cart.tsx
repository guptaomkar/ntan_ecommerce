import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, ChevronLeft, ShoppingBag, AlertCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Product } from "@/components/ProductCard";
import { RoleIndicator } from "@/components/RoleIndicator";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/use-cart";
import { useNotifications, OrderStatus, NotificationType } from "@/hooks/use-notifications";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type CartItem = Product & { quantity: number };

// Function to generate a unique order ID
const generateOrderId = () => {
  return Math.floor(10000 + Math.random() * 90000).toString();
};

const Cart = () => {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { cartItems, removeFromCart, updateQuantity, totalItems, cartTotal, checkout, isStockAvailable } = useCart();
  const { createOrderNotification, addNotification } = useNotifications();
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [stockWarnings, setStockWarnings] = useState<{[key: string]: boolean}>({});
  
  // Check for stock issues on mount and when cart changes
  useEffect(() => {
    const warnings: {[key: string]: boolean} = {};
    cartItems.forEach(item => {
      warnings[item.id.toString()] = !isStockAvailable(item.id, item.quantity);
    });
    setStockWarnings(warnings);
  }, [cartItems, isStockAvailable]);
  
  const subtotal = cartTotal;
  const shipping = subtotal > 0 ? 10.00 : 0;
  const tax = subtotal * 0.07;
  const total = subtotal + shipping + tax;
  
  const handleCheckout = () => {
    // Open confirmation modal
    setIsCheckoutModalOpen(true);
  };
  
  const processCheckout = () => {
    const success = checkout();
    setIsCheckoutModalOpen(false);
    
    if (success === true) {
      // Generate a unique order ID for this purchase
      const orderId = generateOrderId();
      
      // Save order details to localStorage for tracking
      saveOrderToLocalStorage(orderId);
      
      // Create order placed notification for user
      createOrderNotification(orderId, OrderStatus.PLACED, {
        items: cartItems,
        total: total
      });
      
      // Also create an admin notification for the new order
      addNotification({
        title: 'New Order Request',
        description: `Order #${orderId} has been placed and is waiting for confirmation`,
        type: NotificationType.ADMIN_ORDER,
        orderId: orderId,
        orderStatus: OrderStatus.PLACED,
        link: '/admin/orders'
      });
      
      // Simulate order confirmation after a short delay
      setTimeout(() => {
        createOrderNotification(orderId, OrderStatus.CONFIRMED);
      }, 60000); // 1 minute delay
      
      // Navigate to confirmation page or home
      setTimeout(() => {
        navigate("/");
      }, 1500);
    }
  };
  
  // Save order information to localStorage for tracking
  const saveOrderToLocalStorage = (orderId: string) => {
    try {
      // Create order object with products, totals, and timestamps
      const order = {
        id: orderId,
        items: cartItems,
        subtotal,
        shipping,
        tax,
        total,
        status: OrderStatus.PLACED,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        statusHistory: [
          {
            status: OrderStatus.PLACED,
            timestamp: new Date().toISOString()
          }
        ]
      };
      
      // Get existing orders or initialize empty array
      const existingOrdersJSON = localStorage.getItem('userOrders');
      const existingOrders = existingOrdersJSON ? JSON.parse(existingOrdersJSON) : [];
      
      // Add new order to array
      const updatedOrders = [order, ...existingOrders];
      
      // Save back to localStorage
      localStorage.setItem('userOrders', JSON.stringify(updatedOrders));
    } catch (error) {
      console.error('Error saving order to localStorage:', error);
    }
  };
  
  const hasStockIssues = Object.values(stockWarnings).some(warning => warning);
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow py-10">
        <div className="container mx-auto px-4">
          {isLoggedIn && <RoleIndicator requiredRole="user" />}
          <h1 className="text-2xl md:text-3xl font-bold mb-6">Your Shopping Cart</h1>
          
          {cartItems.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Your cart is empty</h2>
              <p className="text-gray-500 mb-6">Looks like you haven't added anything to your cart yet.</p>
              <Link to="/">
                <Button className="bg-joy-red hover:bg-joy-red/90">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  {hasStockIssues && (
                    <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md flex items-start">
                      <AlertCircle className="h-5 w-5 text-yellow-500 mr-2 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-yellow-700">
                        Some items in your cart have stock issues. Please review before checkout.
                      </p>
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-4 px-2">Product</th>
                          <th className="text-center py-4 px-2">Quantity</th>
                          <th className="text-right py-4 px-2">Price</th>
                          <th className="text-right py-4 px-2">Total</th>
                          <th className="py-4 px-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {cartItems.map((item) => (
                          <tr key={item.id} className={`border-b ${stockWarnings[item.id.toString()] ? 'bg-red-50' : ''}`}>
                            <td className="py-4 px-2">
                              <div className="flex items-center">
                                <img 
                                  src={item.image} 
                                  alt={item.name} 
                                  className="w-16 h-16 object-cover rounded mr-4"
                                />
                                <div>
                                  <h3 className="font-medium">{item.name}</h3>
                                  <p className="text-sm text-gray-500">{item.category}</p>
                                  {stockWarnings[item.id.toString()] && (
                                    <p className="text-xs text-red-600 mt-1">
                                      Insufficient stock available
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-2">
                              <div className="flex items-center justify-center">
                                <button 
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  className="w-8 h-8 flex items-center justify-center border rounded-l"
                                >
                                  -
                                </button>
                                <div className="w-10 h-8 flex items-center justify-center border-t border-b">
                                  {item.quantity}
                                </div>
                                <button 
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  className={`w-8 h-8 flex items-center justify-center border rounded-r ${
                                    !isStockAvailable(item.id, item.quantity + 1) ? 'opacity-50 cursor-not-allowed' : ''
                                  }`}
                                  disabled={!isStockAvailable(item.id, item.quantity + 1)}
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="py-4 px-2 text-right">
                              ₹{item.price.toFixed(2)}
                            </td>
                            <td className="py-4 px-2 text-right">
                              ₹{(item.price * item.quantity).toFixed(2)}
                            </td>
                            <td className="py-4 px-2 text-right">
                              <button 
                                onClick={() => removeFromCart(item.id)}
                                className="text-gray-500 hover:text-red-500"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-6">
                    <Link to="/" className="inline-flex items-center text-joy-red hover:underline">
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Continue Shopping
                    </Link>
                  </div>
                </div>
              </div>
              
              {/* Order Summary */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2">
                      <span className="font-medium">Subtotal</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span>Shipping</span>
                      <span>₹{shipping.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span>Tax</span>
                      <span>₹{tax.toFixed(2)}</span>
                    </div>
                    
                    <div className="flex justify-between py-4 font-bold">
                        <span>Total</span>
                      <span>₹{total.toFixed(2)}</span>
                    </div>
                  </div>
                  <Button 
                    className="w-full mt-6 bg-joy-red hover:bg-joy-red/90"
                    onClick={handleCheckout}
                    disabled={hasStockIssues || cartItems.length === 0}
                  >
                    Proceed to Checkout
                  </Button>
                  {hasStockIssues && (
                    <p className="text-xs text-red-600 mt-2 text-center">
                      Please resolve stock issues before checkout
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      
      {/* Checkout Confirmation Modal */}
      <Dialog open={isCheckoutModalOpen} onOpenChange={setIsCheckoutModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Your Purchase</DialogTitle>
            <DialogDescription>
              Are you sure you want to complete this purchase? Your cart contains {totalItems} item(s) for a total of ₹{total.toFixed(2)}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsCheckoutModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="bg-joy-red hover:bg-joy-red/90"
              onClick={processCheckout}
            >
              Complete Purchase
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
};

export default Cart;
