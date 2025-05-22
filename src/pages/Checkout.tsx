import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/use-cart";
import { useNotifications, OrderStatus, NotificationType } from "@/hooks/use-notifications";
import { toast } from "sonner";
import axios from "axios";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";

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

interface CheckoutItem {
  id: string | number;
  productId: string | number;
  name: string;
  price: number;
  quantity: number;
  image: string;
  description?: string;
  category?: string;
  selectedColor?: string;
  selectedSize?: string;
}

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuth();
  const { cartItems, removeFromCart, clearCart, isStockAvailable } = useCart();
  const { createOrderNotification } = useNotifications();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isBuyNowMode, setIsBuyNowMode] = useState(false);
  const [buyNowItem, setBuyNowItem] = useState<CheckoutItem | null>(null);
  const [stockWarnings, setStockWarnings] = useState<{[key: string]: boolean}>({});
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">("razorpay");
  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || "",
    address: "123 Main St",
    city: "Example City",
    postalCode: "12345",
    country: "India",
    phoneNumber: "9876543210"
  });

  // Parse URL parameters and check for Buy Now mode
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const isBuyNow = searchParams.get('buyNow') === 'true';
    
    console.log('Checkout params:', { isBuyNow });
    
    if (isBuyNow) {
      // Retrieve the Buy Now product from sessionStorage
      try {
        const storedProduct = sessionStorage.getItem('buyNowProduct');
        
        if (storedProduct) {
          const parsedProduct = JSON.parse(storedProduct);
          console.log('Retrieved Buy Now product from session:', parsedProduct);
          
          setIsBuyNowMode(true);
          setBuyNowItem(parsedProduct);
        } else {
          console.error('No Buy Now product found in session storage');
          setIsBuyNowMode(false);
          toast.error("Could not find product details. Please try again.");
        }
      } catch (error) {
        console.error('Error retrieving Buy Now product:', error);
        setIsBuyNowMode(false);
        toast.error("An error occurred. Please try again.");
      }
    } else {
      setIsBuyNowMode(false);
      setBuyNowItem(null);
    }
  }, [location.search]);

  // Set user details when available
  useEffect(() => {
    if (user) {
      setShippingAddress(prev => ({
        ...prev,
        fullName: user.name || prev.fullName
      }));
    }
  }, [user]);

  // Check for stock issues in regular cart mode
  useEffect(() => {
    if (!isBuyNowMode) {
      const checkStockWarnings = async () => {
        const warnings: {[key: string]: boolean} = {};
        
        for (const item of cartItems) {
          warnings[item.id.toString()] = !(await isStockAvailable(item.productId, item.quantity));
        }
        
        setStockWarnings(warnings);
      };
      
      checkStockWarnings();
    }
  }, [cartItems, isStockAvailable, isBuyNowMode]);

  // Determine which items to show in checkout
  const checkoutItems = useMemo((): CheckoutItem[] => {
    if (isBuyNowMode && buyNowItem) {
      console.log('Using Buy Now item from session storage:', buyNowItem);
      return [buyNowItem];
    } else {
      console.log('Using regular cart items:', cartItems);
      return cartItems;
    }
  }, [isBuyNowMode, buyNowItem, cartItems]);

  // Calculate totals
  const subtotal = useMemo(() => 
    checkoutItems.reduce((total, item) => total + (item.price * item.quantity), 0),
  [checkoutItems]);
  
  const shipping = subtotal > 0 ? 10.00 : 0; // Value in rupees (₹)
  const tax = subtotal * 0.07;
  const total = subtotal + shipping + tax;

  // Check if there are any stock issues
  const hasStockIssues = !isBuyNowMode && Object.values(stockWarnings).some(warning => warning);

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setShippingAddress(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Create mock Razorpay handler for testing
  const createMockRazorpayHandler = (options: any) => {
    console.log('Creating mock Razorpay handler with options:', options);
    
    return {
      open: () => {
        console.log('Mock Razorpay payment form opened');
        
        setTimeout(async () => {
          console.log('Mock payment successful, calling handler');
          
          if (typeof options.handler === 'function') {
            const mockPaymentData = {
              razorpay_payment_id: `mock_pay_${Date.now()}`,
              razorpay_order_id: options.order_id,
              razorpay_signature: 'mock_signature_not_verified'
            };
            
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
    
    if (checkoutItems.length === 0) {
      toast.error("No items to checkout");
      return;
    }
    
    setIsProcessing(true);
    
    try {
      // Create order object for API
      const orderData = {
        orderItems: checkoutItems.map(item => ({
          name: item.name,
          quantity: item.quantity,
          image: item.image,
          price: item.price,
          product: item.productId
        })),
        shippingAddress: shippingAddress,
        paymentMethod: paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay",
        itemsPrice: subtotal,
        taxPrice: tax,
        shippingPrice: shipping,
        totalPrice: total,
        isPaid: paymentMethod === "razorpay" // Set isPaid based on payment method
      };
      
      console.log('Creating order with data:', orderData);
      
      // Check if an order with the same items already exists in the last 5 minutes
      // This helps prevent duplicate orders from multiple form submissions
      const checkForDuplicates = async () => {
        try {
          const recentOrdersResponse = await api.get('/orders/user/myorders');
          const recentOrders = recentOrdersResponse.data;
          
          if (recentOrders && recentOrders.length > 0) {
            // Get orders from the last 5 minutes
            const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
            const veryRecentOrders = recentOrders.filter((order: any) => {
              return new Date(order.createdAt) > fiveMinutesAgo;
            });
            
            // Check if any recent order has the same items
            for (const order of veryRecentOrders) {
              if (order.orderItems.length === orderData.orderItems.length) {
                // Check if all items match
                const allItemsMatch = orderData.orderItems.every((newItem: any) => {
                  return order.orderItems.some((existingItem: any) => 
                    existingItem.product.toString() === newItem.product.toString() && 
                    existingItem.quantity === newItem.quantity
                  );
                });
                
                if (allItemsMatch) {
                  console.log('Duplicate order detected:', order._id);
                  return order._id;
                }
              }
            }
          }
          return null;
        } catch (error) {
          console.error('Error checking for duplicate orders:', error);
          return null;
        }
      };
      
      // Check for duplicates
      const existingOrderId = await checkForDuplicates();
      
      // If duplicate found, use that order ID instead of creating a new one
      let orderId;
      if (existingOrderId) {
        console.log('Using existing order instead of creating duplicate:', existingOrderId);
        orderId = existingOrderId;
      } else {
        // Send order to API
        const response = await api.post('/orders', orderData);
        orderId = response.data._id || response.data.id;
        console.log('Order created:', orderId);
      }
      
      // Handle Cash on Delivery flow
      if (paymentMethod === "cod") {
        console.log('Processing Cash on Delivery order');
        
        // Handle cart cleanup
        if (isBuyNowMode) {
          sessionStorage.removeItem('buyNowProduct');
          console.log('Buy Now session data cleared');
        } else {
          await clearCart();
          console.log('Cart cleared after checkout');
        }
        
        // Create order notification with pending payment status
        createOrderNotification(orderId, OrderStatus.PROCESSING, {
          items: checkoutItems,
          total: total,
          paymentMethod: "Cash on Delivery"
        });
        
        // Create admin notification
        try {
          await api.post('/notifications', {
            type: NotificationType.ADMIN_ORDER,
            title: "New Order Request (COD)",
            message: `New Cash on Delivery order #${orderId} has been placed`,
            meta: {
              orderId: orderId,
              orderStatus: OrderStatus.PROCESSING,
              paymentMethod: "Cash on Delivery",
              paymentStatus: "Pending"
            }
          });
        } catch (notificationError) {
          console.error('Failed to create admin notification:', notificationError);
        }
        
        // Navigate to order confirmation
        toast.success("Order placed successfully! Payment will be collected upon delivery.");
        setTimeout(() => {
          navigate(`/account/track-order?id=${orderId}`);
        }, 1500);
        
        setIsProcessing(false);
        return;
      }
      
      // Continue with Razorpay payment for "Pay Now" option
      console.log('Creating Razorpay order for amount:', Math.round(total * 100));
      const razorpayResponse = await api.post('/orders/razorpay', {
        amount: Math.round(total * 100),
        orderId: orderId
      });
      
      console.log('Razorpay order created:', razorpayResponse.data);
      
      const razorpayOptions = {
        key: "rzp_test_oqmPoRcY4pnRNX",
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
            
            try {
              await api.post('/orders/verify-payment', paymentData);
              
              // Handle cart cleanup after successful payment
              if (isBuyNowMode) {
                // In Buy Now mode, just clear the session storage item
                sessionStorage.removeItem('buyNowProduct');
                console.log('Buy Now session data cleared');
              } else {
                // In regular mode, clear the entire cart
                await clearCart();
                console.log('Cart cleared after checkout');
              }
              
              // Create order notification
              createOrderNotification(orderId, OrderStatus.PROCESSING, {
                items: checkoutItems,
                total: total
              });
              
              // Create admin notification
              try {
                await api.post('/notifications', {
                  type: NotificationType.ADMIN_ORDER,
                  title: "New Order Request",
                  message: `New order #${orderId} has been placed`,
                  meta: {
                    orderId: orderId,
                    orderStatus: OrderStatus.PROCESSING,
                    paymentMethod: "Razorpay",
                    paymentStatus: "Completed"
                  }
                });
              } catch (notificationError) {
                console.error('Failed to create admin notification:', notificationError);
              }
              
              // Navigate to order confirmation
              toast.success("Payment successful! Order placed.");
              setTimeout(() => {
                navigate(`/account/track-order?id=${orderId}`);
              }, 1500);
            } catch (verificationError: any) {
              console.error('Payment verification failed:', verificationError);
              
              // Log detailed error information for debugging
              if (verificationError.response) {
                console.error('Error response data:', verificationError.response.data);
                console.error('Error response status:', verificationError.response.status);
                console.error('Error response headers:', verificationError.response.headers);
              } else if (verificationError.request) {
                console.error('Error request:', verificationError.request);
              } else {
                console.error('Error message:', verificationError.message);
              }
              
              // Show user-friendly error message
              toast.error("There was a problem confirming your payment. Please contact customer support with order #" + orderId);
              
              // Navigate to order tracking page anyway so user can see their order
              setTimeout(() => {
                navigate(`/account/track-order?id=${orderId}`);
              }, 2000);
            }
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
      
      // Use mock implementation for testing
      const paymentObject = createMockRazorpayHandler(razorpayOptions);
      paymentObject.open();
      
    } catch (error: any) {
      console.error("Error creating order:", error);
      const errorMessage = error.response?.data?.message || 
                           error.response?.data?.error || 
                           "Failed to place order. Please try again.";
      toast.error(errorMessage);
      setIsProcessing(false);
    }
  };

  // Clean up Buy Now data when unmounting if not completed
  useEffect(() => {
    return () => {
      if (isBuyNowMode && !isProcessing) {
        sessionStorage.removeItem('buyNowProduct');
        console.log('Buy Now session data cleared on unmount');
      }
    };
  }, [isBuyNowMode, isProcessing]);

  // Redirect if not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in to continue</h1>
          <Button onClick={() => navigate('/login')}>
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow py-10">
        <div className="container mx-auto px-4">
          <h1 className="text-2xl md:text-3xl font-bold mb-6">
            {isBuyNowMode ? "Complete Your Purchase" : "Checkout"}
          </h1>
          
          {checkoutItems.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-lg mb-4">
                {isBuyNowMode 
                  ? "The selected product couldn't be found. This may be due to a synchronization issue." 
                  : "No items to checkout"}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
                {isBuyNowMode && (
                  <Button onClick={() => navigate(-1)} variant="outline">
                    Go Back to Product
                  </Button>
                )}
                <Button onClick={() => navigate('/cart')}>
                  View Cart
                </Button>
                <Button onClick={() => navigate('/')}>
                  Continue Shopping
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8">
              {/* Checkout Items */}
              <div>
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-xl font-semibold mb-4">
                    {isBuyNowMode ? "Your Item" : "Your Items"}
                  </h2>
                  <div className="divide-y divide-gray-200">
                    {checkoutItems.map((item, index) => (
                      <div key={`${item.id}-${index}`} className="py-4 flex gap-4">
                        <div className="w-20 h-20 flex-shrink-0">
                          <img 
                            src={item.image} 
                            alt={item.name} 
                            className="w-full h-full object-cover rounded-md"
                          />
                        </div>
                        <div className="flex-grow">
                          <h3 className="font-medium">{item.name}</h3>
                          {item.selectedColor && (
                            <div className="text-gray-500 text-sm">Color: {item.selectedColor}</div>
                          )}
                          {item.selectedSize && (
                            <div className="text-gray-500 text-sm">Size: {item.selectedSize}</div>
                          )}
                          <div className="text-gray-500 text-sm">
                            Quantity: {item.quantity}
                          </div>
                          <div className="text-joy-red font-medium mt-1">
                            ₹{(item.price * item.quantity).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Shipping Information */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-xl font-semibold mb-4">Shipping Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-sm font-medium mb-1">Full Name</label>
                      <input
                        type="text"
                        name="fullName"
                        value={shippingAddress.fullName}
                        onChange={handleAddressChange}
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Phone Number</label>
                      <input
                        type="text"
                        name="phoneNumber"
                        value={shippingAddress.phoneNumber}
                        onChange={handleAddressChange}
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                    
                    <div className="col-span-2">
                      <label className="block text-sm font-medium mb-1">Address</label>
                      <input
                        type="text"
                        name="address"
                        value={shippingAddress.address}
                        onChange={handleAddressChange}
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">City</label>
                      <input
                        type="text"
                        name="city"
                        value={shippingAddress.city}
                        onChange={handleAddressChange}
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Postal Code</label>
                      <input
                        type="text"
                        name="postalCode"
                        value={shippingAddress.postalCode}
                        onChange={handleAddressChange}
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Country</label>
                      <input
                        type="text"
                        name="country"
                        value={shippingAddress.country}
                        onChange={handleAddressChange}
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                  </div>
                </div>
                
                {/* Payment Method */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-xl font-semibold mb-4">Payment Method</h2>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="pay-now"
                        name="payment-method"
                        className="h-4 w-4 text-joy-red focus:ring-joy-red"
                        checked={paymentMethod === "razorpay"}
                        onChange={() => setPaymentMethod("razorpay")}
                      />
                      <label htmlFor="pay-now" className="ml-3 block text-sm font-medium">
                        Pay Now (Credit Card, Debit Card, UPI, etc.)
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="radio"
                        id="cod"
                        name="payment-method"
                        className="h-4 w-4 text-joy-red focus:ring-joy-red"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                      />
                      <label htmlFor="cod" className="ml-3 block text-sm font-medium">
                        Cash on Delivery (Pay when you receive your order)
                      </label>
                    </div>
                  </div>
                </div>
                
                {/* Order Summary */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                  <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping</span>
                      <span>₹{shipping.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax</span>
                      <span>₹{tax.toFixed(2)}</span>
                    </div>
                    <div className="border-t pt-3 mt-3">
                      <div className="flex justify-between font-semibold text-lg">
                        <span>Total</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    className="w-full bg-joy-red hover:bg-joy-red/90"
                    size="lg"
                    onClick={processCheckout}
                    disabled={isProcessing || hasStockIssues}
                  >
                    {isProcessing 
                      ? "Processing..." 
                      : paymentMethod === "cod" 
                        ? "Place Order" 
                        : "Pay Now"}
                  </Button>
                  
                  {hasStockIssues && (
                    <p className="text-xs text-red-600 mt-2 text-center">
                      Some items have stock issues
                    </p>
                  )}
                  
                  <Button 
                    variant="outline" 
                    className="w-full mt-4"
                    onClick={() => navigate('/cart')}
                  >
                    Back to Cart
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout; 