import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowLeft, Star, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

interface OrderItem {
  id: number | string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
}

interface Order {
  id: string;
  items: OrderItem[];
  // other order fields...
}

// Define review types
interface Review {
  id: string;
  productId: string | number;
  orderId: string;
  user: {
    name: string;
    avatar?: string;
  };
  rating: number;
  date: string;
  title: string;
  content: string;
  helpful: number;
  images?: string[];
}

const WriteReview = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState("");
  
  // Review state
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<OrderItem | null>(null);
  const [existingReviews, setExistingReviews] = useState<Review[]>([]);
  
  // Check login and load order details
  useEffect(() => {
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    if (!loginStatus) {
      toast.error("Please login to write a review");
      navigate("/login");
      return;
    }
    
    setIsLoggedIn(loginStatus);
    setUserName(localStorage.getItem("userName") || "User");
    
    // Load order from localStorage if orderId provided
    if (orderId) {
      loadOrderDetails(orderId);
    }
    
    // Load existing reviews
    loadExistingReviews();
    
    setIsLoading(false);
  }, [navigate, orderId]);
  
  const loadOrderDetails = (orderId: string) => {
    try {
      const ordersJSON = localStorage.getItem("userOrders");
      if (ordersJSON) {
        const orders = JSON.parse(ordersJSON);
        const order = orders.find((o: Order) => o.id === orderId);
        if (order) {
          setOrder(order);
          // If order has only one product, select it automatically
          if (order.items.length === 1) {
            setSelectedProduct(order.items[0]);
          }
        } else {
          toast.error("Order not found");
        }
      }
    } catch (error) {
      console.error("Error loading order details:", error);
      toast.error("Failed to load order details");
    }
  };
  
  const loadExistingReviews = () => {
    try {
      const storedReviews = localStorage.getItem("productReviews");
      if (storedReviews) {
        const reviews: Review[] = JSON.parse(storedReviews);
        setExistingReviews(reviews);
      }
    } catch (error) {
      console.error("Error loading reviews:", error);
    }
  };
  
  const handleRatingChange = (value: number) => {
    setRating(value);
  };
  
  const handleAddImage = () => {
    // In a real application, this would be an image upload
    // For this demo, we'll just add a placeholder image URL
    if (reviewImages.length < 5) {
      const placeholderUrl = `https://source.unsplash.com/random/300x300?product&sig=${Date.now()}`;
      setReviewImages([...reviewImages, placeholderUrl]);
    } else {
      toast.warning("You can add up to 5 images per review");
    }
  };
  
  const handleRemoveImage = (index: number) => {
    const updatedImages = [...reviewImages];
    updatedImages.splice(index, 1);
    setReviewImages(updatedImages);
  };
  
  const hasAlreadyReviewed = (productId: string | number): boolean => {
    return existingReviews.some(
      review => 
        review.productId.toString() === productId.toString() && 
        review.orderId === orderId
    );
  };
  
  const handleSubmitReview = () => {
    if (!selectedProduct) {
      toast.error("Please select a product to review");
      return;
    }
    
    if (rating === 0) {
      toast.error("Please select a rating");
      return;
    }
    
    if (!reviewTitle.trim()) {
      toast.error("Please provide a review title");
      return;
    }
    
    if (!reviewContent.trim()) {
      toast.error("Please provide review content");
      return;
    }
    
    if (hasAlreadyReviewed(selectedProduct.id)) {
      toast.error("You have already reviewed this product from this order");
      return;
    }
    
    try {
      // Create new review
      const newReview: Review = {
        id: Date.now().toString(),
        productId: selectedProduct.id,
        orderId: orderId || "",
        user: {
          name: userName,
          // In a real app, you would use the user's actual avatar
          avatar: undefined
        },
        rating,
        date: new Date().toISOString(),
        title: reviewTitle,
        content: reviewContent,
        helpful: 0,
        images: reviewImages.length > 0 ? reviewImages : undefined
      };
      
      // Add to existing reviews
      const updatedReviews = [...existingReviews, newReview];
      
      // Save to localStorage
      localStorage.setItem("productReviews", JSON.stringify(updatedReviews));
      
      // Reset form
      setReviewTitle("");
      setReviewContent("");
      setRating(0);
      setReviewImages([]);
      setSelectedProduct(null);
      
      toast.success("Review submitted successfully");
      
      // Navigate back after submission
      setTimeout(() => {
        navigate("/account");
      }, 1500);
    } catch (error) {
      console.error("Error saving review:", error);
      toast.error("Failed to submit review");
    }
  };
  
  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }
  
  if (isLoading) {
    return (
      <>
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center min-h-[400px]">
            <p>Loading...</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }
  
  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate("/account")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Account
        </Button>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Write a Review</CardTitle>
            <CardDescription>
              {order 
                ? `For order #${order.id} placed on ${new Date(order.id).toLocaleDateString()}`
                : "Select an order to review"
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            {order ? (
              <div className="space-y-6">
                {/* Product Selection */}
                {order.items.length > 1 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Select a product to review</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {order.items.map((item) => (
                        <div 
                          key={item.id}
                          className={`border rounded-lg p-4 flex items-center cursor-pointer transition-colors
                            ${selectedProduct?.id === item.id ? 'border-joy-red bg-joy-red/5' : 'border-gray-200 hover:border-gray-300'}
                            ${hasAlreadyReviewed(item.id) ? 'opacity-50 cursor-not-allowed' : ''}
                          `}
                          onClick={() => {
                            if (!hasAlreadyReviewed(item.id)) {
                              setSelectedProduct(item);
                            } else {
                              toast.info("You've already reviewed this product");
                            }
                          }}
                        >
                          <img 
                            src={item.image} 
                            alt={item.name}
                            className="w-16 h-16 object-cover rounded mr-4" 
                          />
                          <div className="flex-1">
                            <h4 className="font-medium">{item.name}</h4>
                            <p className="text-sm text-gray-500">${item.price.toFixed(2)}</p>
                            {hasAlreadyReviewed(item.id) && (
                              <p className="text-xs text-green-600 mt-1">Already reviewed</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedProduct && !hasAlreadyReviewed(selectedProduct.id) ? (
                  <div className="space-y-6">
                    <Separator />
                    
                    {/* Currently Reviewing */}
                    <div className="flex items-center">
                      <img 
                        src={selectedProduct.image} 
                        alt={selectedProduct.name}
                        className="w-12 h-12 object-cover rounded mr-3" 
                      />
                      <div>
                        <h4 className="font-medium">Reviewing</h4>
                        <p className="text-sm">{selectedProduct.name}</p>
                      </div>
                    </div>
                    
                    {/* Rating Selection */}
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium">Overall Rating</h3>
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star
                            key={value}
                            className={`h-8 w-8 cursor-pointer ${
                              value <= (hoveredRating || rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                            }`}
                            onClick={() => handleRatingChange(value)}
                            onMouseEnter={() => setHoveredRating(value)}
                            onMouseLeave={() => setHoveredRating(0)}
                          />
                        ))}
                        <span className="ml-2 text-sm text-gray-500">
                          {rating > 0 ? `${rating} out of 5 stars` : 'Click to rate'}
                        </span>
                      </div>
                    </div>
                    
                    {/* Review Title */}
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium">Review Title</h3>
                      <Input 
                        placeholder="Summarize your experience"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        maxLength={100}
                      />
                    </div>
                    
                    {/* Review Content */}
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium">Review Content</h3>
                      <Textarea 
                        placeholder="Share your experience with this product..."
                        value={reviewContent}
                        onChange={(e) => setReviewContent(e.target.value)}
                        rows={5}
                        maxLength={1000}
                      />
                      <p className="text-xs text-gray-500 text-right">
                        {reviewContent.length}/1000 characters
                      </p>
                    </div>
                    
                    {/* Image Upload */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium">Add Photos (Optional)</h3>
                      <div className="flex flex-wrap gap-3">
                        {reviewImages.map((url, index) => (
                          <div key={index} className="relative group">
                            <img 
                              src={url} 
                              alt={`Review ${index}`} 
                              className="w-20 h-20 object-cover rounded"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                        {reviewImages.length < 5 && (
                          <button
                            type="button"
                            onClick={handleAddImage}
                            className="w-20 h-20 border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-400 transition-colors"
                          >
                            <Upload className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">
                        You can add up to 5 images (for demo purposes, random images will be added)
                      </p>
                    </div>
                    
                    {/* Submit Button */}
                    <div className="flex justify-end mt-6">
                      <Button 
                        variant="outline" 
                        className="mr-3"
                        onClick={() => navigate("/account")}
                      >
                        Cancel
                      </Button>
                      <Button 
                        className="bg-joy-red hover:bg-joy-red/90"
                        onClick={handleSubmitReview}
                      >
                        Submit Review
                      </Button>
                    </div>
                  </div>
                ) : selectedProduct ? (
                  <div className="text-center py-6">
                    <h3 className="text-lg font-medium mb-2">You've already reviewed this product</h3>
                    <p className="text-gray-500 mb-4">
                      You can't review the same product twice for a single order.
                    </p>
                    <Button 
                      onClick={() => setSelectedProduct(null)}
                      variant="outline"
                    >
                      Choose Another Product
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <h3 className="text-lg font-medium mb-2">Select a product to review</h3>
                    <p className="text-gray-500">
                      Choose an item from your order to share your experience.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <h3 className="text-xl font-semibold mb-2">No Order Selected</h3>
                <p className="text-gray-500 mb-4">
                  Please select an order to review or go back to your account page.
                </p>
                <Button 
                  onClick={() => navigate("/account")}
                  className="bg-joy-red hover:bg-joy-red/90"
                >
                  Go to Account
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </>
  );
};

export default WriteReview; 