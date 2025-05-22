import { useState, useEffect } from "react";
import { Star, MessageCircle, ThumbsUp, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

// Define review types
interface Review {
  _id: string;
  product: string;
  user: {
    _id: string;
    name: string;
  };
  rating: number;
  title: string;
  content: string;
  helpful: number;
  images?: string[];
  createdAt: string;
}

interface RatingSummary {
  average: number;
  total: number;
  distribution: { rating: number; percentage: number }[];
}

const ProductDetailReviews = () => {
  const { id: productId } = useParams<{ id: string }>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [helpfulClicked, setHelpfulClicked] = useState<string[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [reviewText, setReviewText] = useState("");
  const [reviewTitle, setReviewTitle] = useState("");
  const [userRating, setUserRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [ratingSummary, setRatingSummary] = useState<RatingSummary>({
    average: 0,
    total: 0,
    distribution: [
      { rating: 5, percentage: 0 },
      { rating: 4, percentage: 0 },
      { rating: 3, percentage: 0 },
      { rating: 2, percentage: 0 },
      { rating: 1, percentage: 0 },
    ],
  });
  const navigate = useNavigate();
  
  // Log product ID for debugging
  useEffect(() => {
    console.log(`ProductDetailReviews - Current product ID from URL: ${productId}, type: ${typeof productId}`);
    if (!productId) {
      console.log("ProductDetailReviews - Warning: No product ID provided in URL params");
    }
  }, [productId]);
  
  // Load reviews for this product from API
  useEffect(() => {
    // Check login status
    const userLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    setIsLoggedIn(userLoggedIn);
    
    // Load reviews from API only if we have a product ID
    const fetchReviews = async () => {
      if (!productId) {
        console.log("ProductDetailReviews - No product ID provided");
        return; // Exit early if no product ID
      }
      
      try {
        console.log(`Fetching reviews for product: ${productId}`);
        const response = await axios.get(`/api/reviews/product/${productId}`);
        console.log("Reviews data:", response.data);
        setReviews(response.data);
        
        // Calculate rating summary if we have reviews
        if (response.data.length > 0) {
          calculateRatingSummary(response.data);
        }
      } catch (error) {
        console.error("Error loading reviews:", error);
        toast.error("Failed to load reviews");
      }
    };
    
    fetchReviews();
    
    // Check if user has purchased this product and if they have already reviewed it (only for logged in users with a valid product ID)
    if (userLoggedIn && productId) {
      const checkUserStatus = async () => {
        try {
          const token = JSON.parse(localStorage.getItem("userInfo") || "{}").accessToken;
          if (!token) return;
          
          // Check purchase status
          const purchaseResponse = await axios.get(`/api/orders/check-product-purchase/${productId}`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });
          
          setHasPurchased(purchaseResponse.data.hasPurchased);
          
          // Check if user has already reviewed this product
          const reviewResponse = await axios.get(`/api/reviews/check/${productId}`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });
          
          console.log("Review check response:", reviewResponse.data);
          setHasReviewed(reviewResponse.data.hasReviewed);
        } catch (error) {
          console.error("Error checking user status:", error);
          // Default to false if there's an error
          setHasPurchased(false);
          setHasReviewed(false);
        }
      };
      
      checkUserStatus();
    }
    
    // Load helpful clicks from localStorage
    const storedHelpfulClicks = localStorage.getItem("helpfulReviewClicks");
    if (storedHelpfulClicks) {
      try {
        setHelpfulClicked(JSON.parse(storedHelpfulClicks));
      } catch (error) {
        console.error("Error loading helpful clicks from localStorage:", error);
      }
    }
  }, [productId]);
  
  // Calculate rating summary from reviews
  const calculateRatingSummary = (reviewsData: Review[]) => {
    const total = reviewsData.length;
    const sum = reviewsData.reduce((acc, r) => acc + r.rating, 0);
    const average = parseFloat((sum / total).toFixed(1));
    
    // Calculate distribution
    const distribution = [5, 4, 3, 2, 1].map(rating => {
      const count = reviewsData.filter(r => r.rating === rating).length;
      const percentage = Math.round((count / total) * 100);
      return { rating, percentage };
    });
    
    setRatingSummary({
      average,
      total,
      distribution
    });
  };
  
  // Handle helpful button click
  const handleHelpfulClick = async (reviewId: string) => {
    if (!isLoggedIn) {
      toast.error("Please log in to mark reviews as helpful");
      return;
    }
    
    if (helpfulClicked.includes(reviewId)) {
      toast.info("You've already marked this review as helpful");
      return;
    }
    
    try {
      const token = JSON.parse(localStorage.getItem("userInfo") || "{}").accessToken;
      await axios.put(`/api/reviews/${reviewId}/helpful`, {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      // Update local state
      setHelpfulClicked(prev => [...prev, reviewId]);
      localStorage.setItem("helpfulReviewClicks", JSON.stringify([...helpfulClicked, reviewId]));
      
      // Update review in the list
      setReviews(reviews.map(review => 
        review._id === reviewId 
          ? { ...review, helpful: review.helpful + 1 } 
          : review
      ));
      
      toast.success("Thanks for your feedback!");
    } catch (error) {
      console.error("Error marking review as helpful:", error);
      toast.error("Failed to mark review as helpful");
    }
  };
  
  // Handle login
  const handleLogin = () => {
    navigate("/login", { state: { from: `/product/${productId}` } });
  };
  
  // Handle review submission
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isLoggedIn) {
      toast.error("Please log in to submit a review");
      return;
    }
    
    if (userRating === 0) {
      toast.error("Please select a rating");
      return;
    }
    
    if (!reviewTitle.trim()) {
      toast.error("Please enter a review title");
      return;
    }
    
    if (!reviewText.trim()) {
      toast.error("Please enter review content");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const token = JSON.parse(localStorage.getItem("userInfo") || "{}").accessToken;
      await axios.post(`/api/reviews`, {
        productId,
        rating: userRating,
        title: reviewTitle,
        content: reviewText
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      toast.success("Review submitted successfully!");
      
      // Reset form
      setReviewTitle("");
      setReviewText("");
      setUserRating(0);
      
      // Set hasReviewed to true to hide the form
      setHasReviewed(true);
      
      // Refresh reviews
      const response = await axios.get(`/api/reviews/product/${productId}`);
      console.log("Fresh reviews after submission:", response.data);
      setReviews(response.data);
      
      // Update rating summary
      if (response.data.length > 0) {
        calculateRatingSummary(response.data);
      }
    } catch (error: any) {
      console.error("Error submitting review:", error);
      if (error.response?.data?.message === "You can only review products you have purchased") {
        toast.error("You can only review products you have purchased");
      } else if (error.response?.data?.message === "Product already reviewed") {
        toast.error("You have already reviewed this product");
        setHasReviewed(true);
      } else {
        toast.error("Failed to submit review");
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Handle review deletion
  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete your review? This action cannot be undone.")) {
      return;
    }
    
    try {
      const token = JSON.parse(localStorage.getItem("userInfo") || "{}").accessToken;
      await axios.delete(`/api/reviews/${reviewId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      // Remove review from local state
      setReviews(reviews.filter(review => review._id !== reviewId));
      
      // Update rating summary
      if (reviews.length > 1) {
        const newReviews = reviews.filter(review => review._id !== reviewId);
        calculateRatingSummary(newReviews);
      } else {
        // Reset to default if this was the only review
        setRatingSummary({
          average: 0,
          total: 0,
          distribution: [
            { rating: 5, percentage: 0 },
            { rating: 4, percentage: 0 },
            { rating: 3, percentage: 0 },
            { rating: 2, percentage: 0 },
            { rating: 1, percentage: 0 },
          ],
        });
      }
      
      // Set hasReviewed to false so user can write a new review
      setHasReviewed(false);
      
      toast.success("Review deleted successfully!");
    } catch (error) {
      console.error("Error deleting review:", error);
      toast.error("Failed to delete review");
    }
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  };
  
  return (
    <section className="pt-16 pb-24 border-t border-gray-200" id="reviews">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-12">
          <h2 className="text-3xl font-bold">Customer Reviews</h2>
          {isLoggedIn ? (
            hasReviewed ? (
              <div className="text-sm text-green-600">
                You have already reviewed this product
              </div>
            ) : hasPurchased ? (
              <Button className="btn-joy" onClick={() => document.getElementById('reviewForm')?.scrollIntoView({ behavior: 'smooth' })}>
                Write a Review
              </Button>
            ) : (
              <div className="text-sm text-gray-500">
                Purchase this product to write a review
              </div>
            )
          ) : (
            <Button className="btn-joy" onClick={handleLogin}>Login to Write a Review</Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-16">
          {/* Rating Summary */}
          <div className="lg:col-span-5 space-y-8">
            <div className="text-center p-6 bg-gray-50 rounded-2xl">
              <div className="text-5xl font-bold mb-2">{ratingSummary.average || 0}</div>
              <div className="flex justify-center mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < Math.floor(ratingSummary.average || 0)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-gray-600">Based on {ratingSummary.total || 0} reviews</p>
            </div>
            
            <div className="space-y-3">
              {ratingSummary.distribution.map((item) => (
                <div key={item.rating} className="flex items-center">
                  <div className="flex items-center w-16">
                    <span className="font-medium">{item.rating}</span>
                    <Star className="w-4 h-4 text-yellow-400 ml-1" />
                  </div>
                  <div className="flex-grow mx-3">
                    <Progress value={item.percentage} className="h-2" />
                  </div>
                  <div className="w-10 text-right text-sm text-gray-500">
                    {item.percentage}%
                  </div>
                </div>
              ))}
            </div>

            {/* Review Form - Only shown when logged in, purchased the product, and hasn't reviewed yet */}
            {isLoggedIn && hasPurchased && !hasReviewed ? (
              <form id="reviewForm" onSubmit={handleReviewSubmit} className="mt-8 p-6 border rounded-lg">
                <h3 className="text-lg font-medium mb-4">Write Your Review</h3>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Your Rating</label>
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setUserRating(i + 1)}
                        className="focus:outline-none"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            i < userRating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="mb-4">
                  <label htmlFor="title" className="block text-sm font-medium mb-2">
                    Review Title
                  </label>
                  <input
                    id="title"
                    type="text"
                    placeholder="Give your review a title..."
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  />
                </div>
                
                <div className="mb-4">
                  <label htmlFor="review" className="block text-sm font-medium mb-2">
                    Review
                  </label>
                  <Textarea
                    id="review"
                    placeholder="Share your thoughts about this product..."
                    rows={4}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    className="w-full"
                  />
                </div>
                
                <Button type="submit" className="btn-joy" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            ) : isLoggedIn && hasReviewed ? (
              <div className="mt-8 p-6 bg-green-50 rounded-lg text-center border border-green-200">
                <p className="text-green-600 mb-4">You have already reviewed this product.</p>
                <p className="text-sm text-gray-600">Your review is displayed in the reviews section.</p>
              </div>
            ) : isLoggedIn ? (
              <div className="mt-8 p-6 bg-gray-50 rounded-lg text-center">
                <p className="text-gray-600 mb-4">You must purchase this product to write a review.</p>
              </div>
            ) : (
              <div className="mt-8 p-6 bg-gray-50 rounded-lg text-center">
                <p className="text-gray-600 mb-4">Please log in to write a review.</p>
                <Button onClick={handleLogin} className="btn-joy">
                  Login
                </Button>
              </div>
            )}
          </div>
          
          {/* Reviews List */}
          <div className="lg:col-span-7">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg">Customer Reviews ({reviews.length})</h3>
              <p className="text-gray-500 text-sm">Scroll to view all reviews</p>
            </div>
            <div className="max-h-[500px] overflow-y-auto pr-4 
              scrollbar-thin scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400 
              scrollbar-track-gray-100 scroll-smooth rounded-lg border border-gray-100 p-4">
              {reviews.length > 0 ? reviews.map((review) => {
                // Check if this review belongs to the current user
                let userId = null;
                try {
                  const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
                  userId = userInfo._id || userInfo.id; // Try both common ID formats
                } catch (error) {
                  console.error("Error parsing user info:", error);
                }
                const isUserReview = isLoggedIn && userId && (userId === review.user._id);
                
                return (
                  <div 
                    key={review._id} 
                    className={`border-b border-gray-200 pb-8 mb-8 last:border-b-0 last:mb-0 last:pb-0 ${
                      isUserReview ? 'bg-green-50 p-4 rounded-lg border border-green-200' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center">
                        <Avatar className="h-10 w-10 mr-3">
                          <AvatarFallback>{review.user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-medium">
                            {review.user.name}
                            {isUserReview && <span className="ml-2 text-green-600 text-sm">(Your Review)</span>}
                          </h4>
                          <p className="text-gray-500 text-sm">{formatDate(review.createdAt)}</p>
                        </div>
                      </div>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < review.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    
                    <h4 className="font-medium text-lg mb-2">{review.title}</h4>
                    <p className="text-gray-600 mb-4">{review.content}</p>
                    
                    {review.images && review.images.length > 0 && (
                      <div className="flex flex-wrap gap-3 mb-4">
                        {review.images.map((image, i) => (
                          <div
                            key={i}
                            className="h-20 w-20 rounded-lg overflow-hidden border border-gray-200"
                          >
                            <img
                              src={image}
                              alt={`Review ${review._id} image ${i + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="flex items-center mt-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleHelpfulClick(review._id)}
                        disabled={helpfulClicked.includes(review._id) || isUserReview}
                        className={`text-gray-600 hover:text-gray-900 ${
                          helpfulClicked.includes(review._id) || isUserReview ? "opacity-50" : ""
                        }`}
                      >
                        <ThumbsUp className="h-4 w-4 mr-1" />
                        <span>Helpful ({review.helpful})</span>
                      </Button>
                      {isUserReview && (
                        <>
                          <span className="text-sm text-gray-500 mx-3">You cannot mark your own review as helpful</span>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteReview(review._id)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            <span>Delete</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              }) : (
                <div className="text-center p-8 text-gray-500">
                  No reviews yet. Be the first to review this product!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetailReviews;
