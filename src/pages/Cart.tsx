import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, ChevronLeft, ShoppingBag, AlertCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { RoleIndicator } from "@/components/RoleIndicator";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/use-cart";
import { toast } from "sonner";

const Cart = () => {
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuth();
  const { cartItems, removeFromCart, updateQuantity, totalItems, cartTotal, isStockAvailable } = useCart();
  const [stockWarnings, setStockWarnings] = useState<{[key: string]: boolean}>({});
  
  // Check for stock issues on mount and when cart changes
  useEffect(() => {
    const warnings: {[key: string]: boolean} = {};
    cartItems.forEach(item => {
      warnings[item.id.toString()] = !isStockAvailable(item.productId, item.quantity);
    });
    setStockWarnings(warnings);
  }, [cartItems, isStockAvailable]);
  
  const subtotal = cartTotal;
  const shipping = subtotal > 0 ? 10.00 : 0; // Value in rupees (₹)
  const tax = subtotal * 0.07;
  const total = subtotal + shipping + tax;
  
  const hasStockIssues = Object.values(stockWarnings).some(warning => warning);
  
  const handleCheckout = () => {
    // Navigate to the dedicated checkout page
    navigate('/checkout');
  };
  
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
      
      <Footer />
    </div>
  );
};

export default Cart;
