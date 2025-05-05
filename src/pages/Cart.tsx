import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, ChevronLeft, ShoppingBag, AlertCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { RoleIndicator } from "@/components/RoleIndicator";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/use-cart";
import { useNotifications, OrderStatus, NotificationType } from "@/hooks/use-notifications";
import { toast } from "sonner";
// Fix the import to use named export 
import axios from "axios";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

// Create an API instance
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add interceptor to include auth token
api.interceptors.request.use(config => {
  const userInfo = localStorage.getItem('userInfo');
  if (userInfo) {
    const parsedUserInfo = JSON.parse(userInfo);
    if (parsedUserInfo.accessToken) {
      config.headers.Authorization = `Bearer ${parsedUserInfo.accessToken}`;
    }
  }
  return config;
}, error => {
  return Promise.reject(error);
});

// Declare the Razorpay type for TypeScript
declare global {
  interface Window {
    Razorpay: any;
  }
}

const Cart = () => {
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuth();
  const { cartItems, removeFromCart, updateQuantity, totalItems, cartTotal, clearCart, isStockAvailable } = useCart();
  const { createOrderNotification } = useNotifications();
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [stockWarnings, setStockWarnings] = useState<{[key: string]: boolean}>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || "",
    address: "123 Main St",
    city: "Example City",
    postalCode: "12345",
    country: "India",
    phoneNumber: "9876543210"
  });
  
  // Check for stock issues on mount and when cart changes
  useEffect(() => {
    const warnings: {[key: string]: boolean} = {};
    cartItems.forEach(item => {
      warnings[item.id.toString()] = !isStockAvailable(item.productId, item.quantity);
    });
    setStockWarnings(warnings);
  }, [cartItems, isStockAvailable]);
  
  useEffect(() => {
    if (user) {
      setShippingAddress(prev => ({
        ...prev,
        fullName: user.name || prev.fullName
      }));
    }
  }, [user]);
  
  const subtotal = cartTotal;
  const shipping = subtotal > 0 ? 10.00 : 0;
  const tax = subtotal * 0.07;
  const total = subtotal + shipping + tax;
  
  const handleCheckout = () => {
    // Open confirmation modal
    setIsCheckoutModalOpen(true);
  };
  
  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setShippingAddress(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      document.body.appendChild(script);
      
      script.onload = () => {
        console.log('Razorpay script loaded successfully');
        resolve(true);
      };
      
      script.onerror = () => {
        console.error('Failed to load Razorpay script');
        resolve(false);
      };
    });
  };
  
  // Add this function to create a mock Razorpay handler
  const createMockRazorpayHandler = (options: any) => {
    console.log('Creating mock Razorpay handler with options:', options);
    
    // Return a mock Razorpay object
    return {
      open: () => {
        console.log('Mock Razorpay payment form opened');
        
        // Simulate a delay for payment processing
        setTimeout(async () => {
          console.log('Mock payment successful, calling handler');
          
          // Simulate payment success
          if (typeof options.handler === 'function') {
            // Generate mock payment data
            const mockPaymentData = {
              razorpay_payment_id: `mock_pay_${Date.now()}`,
              razorpay_order_id: options.order_id,
              razorpay_signature: 'mock_signature_not_verified'
            };
            
            // Call the handler with the mock data
            await options.handler(mockPaymentData);
          }
        }, 2000);
      }
    };
  };

  const processCheckout = async () => {
    if (!isLoggedIn || !user) {
      toast.error("Please log in to checkout");
      return;
    }
    
    if (cartItems.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    
    setIsProcessing(true);
    
    try {
      // Create an order object for the API
      const orderData = {
        orderItems: cartItems.map(item => ({
          name: item.name,
          quantity: item.quantity,
          image: item.image,
          price: item.price,
          product: item.productId
        })),
        shippingAddress: shippingAddress,
        paymentMethod: "Razorpay",
        itemsPrice: subtotal,
        taxPrice: tax,
        shippingPrice: shipping,
        totalPrice: total
      };
      
      console.log('Creating order with data:', orderData);
      
      // Send the order to the API - use api.post directly
      const response = await api.post('/orders', orderData);
      
      // Get the order ID from the response
      const orderId = response.data._id || response.data.id;
      console.log('Order created:', orderId);
      
      // Create Razorpay order
      console.log('Creating Razorpay order for amount:', Math.round(total * 100));
      const razorpayResponse = await api.post('/orders/razorpay', {
        amount: Math.round(total * 100), // Amount in smallest currency unit (paise)
        orderId: orderId
      });
      
      console.log('Razorpay order created:', razorpayResponse.data);
      
      const razorpayOptions = {
        key: "rzp_test_oqmPoRcY4pnRNX", // Updated to match the backend key
        amount: Math.round(total * 100),
        currency: "INR",
        name: "Your Store Name",
        description: "Purchase",
        order_id: razorpayResponse.data.id,
        handler: async function (response: any) {
          try {
            console.log('Payment successful, verifying payment:', response);
            // Verify payment with backend
            const paymentData = {
              orderId: orderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature
            };
            
            await api.post('/orders/verify-payment', paymentData);
            
            // Clear the cart after successful payment
            clearCart();
            
            // Create order placed notification for user
            createOrderNotification(orderId, OrderStatus.PROCESSING, {
              items: cartItems,
              total: total
            });
            
            // Also create an admin notification for the new order using the notification API
            try {
              await api.post('/notifications', {
                type: NotificationType.ADMIN_ORDER,
                title: "New Order Request",
                message: `New order #${orderId} has been placed`,
                meta: {
                  orderId: orderId,
                  orderStatus: OrderStatus.PROCESSING
                }
              });
            } catch (notificationError) {
              console.error('Failed to create admin notification:', notificationError);
              // Continue with checkout flow even if notification fails
            }
            
            setIsCheckoutModalOpen(false);
            
            // Navigate to order confirmation or tracking page
            toast.success("Payment successful! Order placed.");
            setTimeout(() => {
              navigate(`/account/track-order?id=${orderId}`);
            }, 1500);
          } catch (error: any) {
            console.error('Payment verification failed:', error);
            toast.error(error.response?.data?.message || 'Payment verification failed');
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: user.name,
          email: user.email,
          contact: shippingAddress.phoneNumber
        },
        notes: {
          address: `${shippingAddress.address}, ${shippingAddress.city}, ${shippingAddress.postalCode}, ${shippingAddress.country}`
        },
        theme: {
          color: "#FF385C"
        },
        modal: {
          ondismiss: function() {
            setIsProcessing(false);
            console.log('Checkout cancelled by user');
          }
        }
      };
      
      console.log('Opening Razorpay payment form');
      
      // Use the mock implementation instead of the real Razorpay SDK
      // This circumvents any actual API calls to Razorpay
      const paymentObject = createMockRazorpayHandler(razorpayOptions);
      paymentObject.open();
      
      // Uncomment below to use the real Razorpay when it's working
      // const paymentObject = new window.Razorpay(razorpayOptions);
      // paymentObject.open();
      
    } catch (error: any) {
      console.error("Error creating order:", error);
      const errorMessage = error.response?.data?.message || 
                           error.response?.data?.error || 
                           "Failed to place order. Please try again.";
      toast.error(errorMessage);
      setIsProcessing(false);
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
              <p className="text-gray-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
              <Button asChild size="lg">
                <Link to="/">Start Shopping</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 text-xs font-medium uppercase text-gray-500">
                        <tr>
                          <th className="px-6 py-3 text-left">Product</th>
                          <th className="px-6 py-3 text-center">Quantity</th>
                          <th className="px-6 py-3 text-right">Price</th>
                          <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {cartItems.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4">
                              <div className="flex items-center">
                                <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                                  <img
                                    src={item.image || "/placeholder.svg"}
                                    alt={item.name}
                                    className="h-full w-full object-cover object-center"
                                  />
                                </div>
                                <div className="ml-4 flex-1">
                                  <div className="font-medium text-gray-900">{item.name}</div>
                                  
                                  {/* Stock warning */}
                                  {stockWarnings[item.id.toString()] && (
                                    <div className="flex items-center text-red-500 text-xs mt-1">
                                      <AlertCircle className="h-3 w-3 mr-1" />
                                      Limited stock available
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-full"
                                  onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                                >
                                  -
                                </Button>
                                <span className="mx-3 w-8 text-center">{item.quantity}</span>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-full"
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  disabled={stockWarnings[item.id.toString()]}
                                >
                                  +
                                </Button>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="text-gray-900 font-medium">₹{(item.price * item.quantity).toFixed(2)}</div>
                              <div className="text-gray-500 text-xs">₹{item.price.toFixed(2)} each</div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeFromCart(item.id)}
                              >
                                <Trash2 className="h-5 w-5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
                  <div className="space-y-3">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Shipping</span>
                      <span>₹{shipping.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Tax</span>
                      <span>₹{tax.toFixed(2)}</span>
                    </div>
                    <div className="border-t pt-3 mt-3">
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 space-y-4">
                    <Button 
                      className="w-full bg-joy-red hover:bg-joy-red/90" 
                      size="lg"
                      onClick={handleCheckout}
                      disabled={cartItems.length === 0 || hasStockIssues || !isLoggedIn}
                    >
                      Checkout
                    </Button>
                    {hasStockIssues && (
                      <p className="text-xs text-red-600 mt-2 text-center">
                        Please resolve stock issues before checkout
                      </p>
                    )}
                    <Button variant="outline" className="w-full" asChild>
                      <Link to="/">
                        <ChevronLeft className="mr-1 h-4 w-4" /> Continue Shopping
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      
      {/* Checkout Confirmation Modal */}
      <Dialog open={isCheckoutModalOpen} onOpenChange={setIsCheckoutModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Purchase</DialogTitle>
            <DialogDescription>
              Please review your shipping details before proceeding with payment.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-1 gap-2">
              <label htmlFor="fullName" className="text-sm font-medium">Full Name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                value={shippingAddress.fullName}
                onChange={handleAddressChange}
                className="border rounded-md px-3 py-2"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <label htmlFor="phoneNumber" className="text-sm font-medium">Phone Number</label>
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="text"
                value={shippingAddress.phoneNumber}
                onChange={handleAddressChange}
                className="border rounded-md px-3 py-2"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <label htmlFor="address" className="text-sm font-medium">Address</label>
              <input
                id="address"
                name="address"
                type="text"
                value={shippingAddress.address}
                onChange={handleAddressChange}
                className="border rounded-md px-3 py-2"
                required
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid grid-cols-1 gap-2">
                <label htmlFor="city" className="text-sm font-medium">City</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={shippingAddress.city}
                  onChange={handleAddressChange}
                  className="border rounded-md px-3 py-2"
                  required
                />
              </div>
              
              <div className="grid grid-cols-1 gap-2">
                <label htmlFor="postalCode" className="text-sm font-medium">Postal Code</label>
                <input
                  id="postalCode"
                  name="postalCode"
                  type="text"
                  value={shippingAddress.postalCode}
                  onChange={handleAddressChange}
                  className="border rounded-md px-3 py-2"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-2">
              <label htmlFor="country" className="text-sm font-medium">Country</label>
              <input
                id="country"
                name="country"
                type="text"
                value={shippingAddress.country}
                onChange={handleAddressChange}
                className="border rounded-md px-3 py-2"
                required
              />
            </div>
          </div>
          
          <div className="border-t pt-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm mb-2">
              <span>Shipping</span>
              <span>₹{shipping.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm mb-2">
              <span>Tax</span>
              <span>₹{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base mt-2">
              <span>Total</span>
              <span>₹{total.toFixed(2)}</span>
            </div>
          </div>
          
          <DialogFooter className="sm:justify-between">
            <Button
              variant="outline"
              onClick={() => setIsCheckoutModalOpen(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-joy-red hover:bg-joy-red/90"
              onClick={processCheckout}
              disabled={isProcessing}
            >
              {isProcessing ? "Processing..." : "Complete Purchase"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
};

export default Cart;
