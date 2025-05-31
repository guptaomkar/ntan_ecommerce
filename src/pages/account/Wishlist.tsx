import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useWishlist } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";
import { Heart, ShoppingCart, Trash2, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";

// Placeholder image to use when product image is not available
const PLACEHOLDER_IMAGE = "/placeholder-product.jpg";

const Wishlist = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { wishlistItems, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  useEffect(() => {
    // Check if user is logged in
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    if (!loginStatus) {
      toast({
        variant: "destructive",
        title: "Please login",
        description: "You need to be logged in to access your wishlist.",
      });
      navigate("/login");
      return;
    }
    
    setIsLoggedIn(loginStatus);
  }, [navigate, toast]);

  const handleRemoveFromWishlist = (productId: string | number) => {
    removeFromWishlist(productId);
    toast({
      title: "Item removed",
      description: "The item has been removed from your wishlist.",
    });
  };

  const handleAddToCart = (product: any) => {
    addToCart({
      ...product,
      quantity: 1,
    });
    toast({
      title: "Added to cart",
      description: "The item has been added to your cart.",
    });
  };

  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-6 flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-2"
            onClick={() => navigate("/account")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">My Wishlist</h1>
            <p className="text-gray-600">
              {wishlistItems.length} {wishlistItems.length === 1 ? "item" : "items"} saved
            </p>
          </div>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-gray-100 p-6 mb-4">
              <Heart className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium mb-2">Your wishlist is empty</h3>
            <p className="text-gray-500 mb-4">Add items you love to your wishlist. Review them anytime and easily move them to the cart.</p>
            <Button className="bg-joy-red hover:bg-joy-red/90" asChild>
              <Link to="/">Continue Shopping</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {wishlistItems.map((product) => (
              <Card key={product.id} className="overflow-hidden group">
                <Link to={`/product/${product.id}`} className="block relative">
                  <div className="w-full aspect-square bg-gray-100 overflow-hidden">
                    {/* Image with fallback handling */}
                    <img
                      src={product.image || "/placeholder.svg"}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  {product.isOnSale && (
                    <Badge className="absolute top-2 left-2 bg-joy-red">Sale</Badge>
                  )}
                  {product.isNewArrival && (
                    <Badge className="absolute top-2 right-2">New</Badge>
                  )}
                </Link>
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleRemoveFromWishlist(String(product.id))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                
                <CardContent className="p-4">
                  <Link to={`/product/${product.id}`} className="block">
                    <h3 className="font-semibold text-sm line-clamp-2 mb-1 hover:text-joy-red transition-colors">
                      {product.name}
                    </h3>
                  </Link>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-joy-red">
                          ₹{product.price.toLocaleString()}
                        </span>
                        {product.originalPrice && (
                          <span className="text-gray-500 text-sm line-through">
                            ₹{product.originalPrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                      {product.originalPrice && (
                        <span className="text-green-600 text-xs">
                          {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% off
                        </span>
                      )}
                    </div>
                    <Button
                      size="icon"
                      className="h-8 w-8 bg-joy-red hover:bg-joy-red/90 rounded-full"
                      onClick={() => handleAddToCart(product)}
                    >
                      <ShoppingCart className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
};

export default Wishlist; 