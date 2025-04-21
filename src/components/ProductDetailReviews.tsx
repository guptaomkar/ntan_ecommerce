import { useState, useEffect } from "react";
import { Star, MessageCircle, ThumbsUp } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";

// Define review types
interface Review {
  id: string;
  productId: string | number;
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
  
  // Load reviews for this product from localStorage
  useEffect(() => {
    if (!productId) return;
    
    // Check login status
    const userLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    setIsLoggedIn(userLoggedIn);
    
    // Load reviews from localStorage
    const storedReviews = localStorage.getItem("productReviews");
    if (storedReviews) {
      try {
        const allReviews: Review[] = JSON.parse(storedReviews);
        // Filter reviews for this product only
        const productReviews = allReviews.filter(
          review => review.productId.toString() === productId.toString()
        );
        
        setReviews(productReviews);
        
        // Calculate rating summary if we have reviews
        if (productReviews.length > 0) {
          calculateRatingSummary(productReviews);
        }
      } catch (error) {
        console.error("Error loading reviews from localStorage:", error);
      }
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
  
  // Calculate rating summary based on current reviews
  const calculateRatingSummary = (reviewsData: Review[]) => {
    const total = reviewsData.length;
    if (total === 0) return;
    
    const sum = reviewsData.reduce((acc, review) => acc + review.rating, 0);
    const average = parseFloat((sum / total).toFixed(1));
    
    // Count reviews by rating
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviewsData.forEach(review => {
      counts[review.rating as keyof typeof counts]++;
    });
    
    // Calculate percentages
    const distribution = Object.entries(counts).map(([rating, count]) => ({
      rating: Number(rating),
      percentage: Math.round((count / total) * 100)
    })).sort((a, b) => b.rating - a.rating); // Sort by rating descending
    
    setRatingSummary({
      average,
      total,
      distribution
    });
  };
  
  const handleHelpfulClick = (reviewId: string) => {
    if (!isLoggedIn) {
      toast.error("Please log in to mark reviews as helpful");
      return;
    }
    
    if (!helpfulClicked.includes(reviewId)) {
      const newHelpfulClicked = [...helpfulClicked, reviewId];
      setHelpfulClicked(newHelpfulClicked);
      
      // Update reviews with new helpful count
      const updatedReviews = reviews.map(review => 
        review.id === reviewId 
          ? { ...review, helpful: review.helpful + 1 } 
          : review
      );
      setReviews(updatedReviews);
      
      // Save to localStorage
      localStorage.setItem("helpfulReviewClicks", JSON.stringify(newHelpfulClicked));
      
      // Update all reviews in localStorage
      updateReviewsInLocalStorage(updatedReviews);
    } else {
      const newHelpfulClicked = helpfulClicked.filter(id => id !== reviewId);
      setHelpfulClicked(newHelpfulClicked);
      
      // Update reviews with new helpful count
      const updatedReviews = reviews.map(review => 
        review.id === reviewId 
          ? { ...review, helpful: review.helpful - 1 } 
          : review
      );
      setReviews(updatedReviews);
      
      // Save to localStorage
      localStorage.setItem("helpfulReviewClicks", JSON.stringify(newHelpfulClicked));
      
      // Update all reviews in localStorage
      updateReviewsInLocalStorage(updatedReviews);
    }
  };
  
  // Helper function to update reviews in localStorage
  const updateReviewsInLocalStorage = (updatedProductReviews: Review[]) => {
    const storedReviews = localStorage.getItem("productReviews");
    if (storedReviews) {
      try {
        const allReviews: Review[] = JSON.parse(storedReviews);
        
        // Remove old reviews for this product
        const otherReviews = allReviews.filter(
          review => review.productId.toString() !== productId?.toString()
        );
        
        // Add updated reviews
        const newAllReviews = [...otherReviews, ...updatedProductReviews];
        
        // Save back to localStorage
        localStorage.setItem("productReviews", JSON.stringify(newAllReviews));
      } catch (error) {
        console.error("Error updating reviews in localStorage:", error);
      }
    } else {
      // If no reviews existed before, just save these
      localStorage.setItem("productReviews", JSON.stringify(updatedProductReviews));
    }
  };

  // Handle review deletion
  const handleDeleteReview = (reviewId: string) => {
    // Confirm deletion
    if (!window.confirm("Are you sure you want to delete your review? This action cannot be undone.")) {
      return;
    }
    
    // Filter out the deleted review
    const updatedReviews = reviews.filter(review => review.id !== reviewId);
    setReviews(updatedReviews);
    
    // Update localStorage
    updateReviewsInLocalStorage(updatedReviews);
    
    // Update rating summary
    if (updatedReviews.length > 0) {
      calculateRatingSummary(updatedReviews);
    } else {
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
    
    toast.success("Your review has been deleted");
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!productId) {
      toast.error("Cannot identify the product to review");
      return;
    }
    
    if (!reviewTitle.trim() || !reviewText.trim() || userRating === 0) {
      toast.error("Please provide a title, review text, and rating.");
      return;
    }
    
    // Get user info
    const userName = localStorage.getItem("userName") || "Anonymous User";
    
    // Create new review
    const newReview: Review = {
      id: Date.now().toString(),
      productId,
      user: {
        name: userName,
        // If you have user avatars, you can add them here
      },
      rating: userRating,
      date: new Date().toLocaleDateString('en-US', {
        year: 'numeric', 
        month: 'long', 
        day: 'numeric'
      }),
      title: reviewTitle,
      content: reviewText,
      helpful: 0
    };
    
    // Add to reviews
    const updatedReviews = [...reviews, newReview];
    setReviews(updatedReviews);
    
    // Update localStorage
    updateReviewsInLocalStorage(updatedReviews);
    
    // Update rating summary
    calculateRatingSummary(updatedReviews);
    
    toast.success("Thank you for your review!");
    setReviewTitle("");
    setReviewText("");
    setUserRating(0);
  };

  const handleLogin = () => {
    navigate("/login");
  };
  
  // If we have no reviews yet, show a simplified view
  if (reviews.length === 0) {
    return (
      <section className="pt-16 pb-24 border-t border-gray-200" id="reviews">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-3xl font-bold">Customer Reviews</h2>
            {isLoggedIn ? (
              <Button className="btn-joy">Write a Review</Button>
            ) : (
              <Button className="btn-joy" onClick={handleLogin}>Login to Write a Review</Button>
            )}
          </div>
          
          <div className="text-center py-16">
            <MessageCircle className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-2xl font-semibold mb-2">No Reviews Yet</h3>
            <p className="text-gray-500 mb-8">Be the first to review this product</p>
            
            {isLoggedIn ? (
              <form onSubmit={handleReviewSubmit} className="max-w-md mx-auto p-6 border rounded-lg">
                <h3 className="text-lg font-medium mb-4">Write Your Review</h3>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Your Rating</label>
                  <div className="flex justify-center">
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
                
                <Button type="submit" className="btn-joy w-full">
                  Submit Review
                </Button>
              </form>
            ) : (
              <div className="max-w-md mx-auto p-6 bg-gray-50 rounded-lg text-center">
                <p className="text-gray-600 mb-4">Please log in to write a review.</p>
                <Button onClick={handleLogin} className="btn-joy">
                  Login
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }
  
  return (
    <section className="pt-16 pb-24 border-t border-gray-200" id="reviews">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-12">
          <h2 className="text-3xl font-bold">Customer Reviews</h2>
          {isLoggedIn ? (
            <Button className="btn-joy">Write a Review</Button>
          ) : (
            <Button className="btn-joy" onClick={handleLogin}>Login to Write a Review</Button>
          )}
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-16">
          {/* Rating Summary */}
          <div className="lg:col-span-5 space-y-8">
            <div className="text-center p-6 bg-gray-50 rounded-2xl">
              <div className="text-5xl font-bold mb-2">{ratingSummary.average}</div>
              <div className="flex justify-center mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < Math.floor(ratingSummary.average)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-gray-600">Based on {ratingSummary.total} reviews</p>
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

            {/* Review Form - Only shown when logged in */}
            {isLoggedIn ? (
              <form onSubmit={handleReviewSubmit} className="mt-8 p-6 border rounded-lg">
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
                
                <Button type="submit" className="btn-joy">
                  Submit Review
                </Button>
              </form>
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
              {reviews.map((review) => (
                <div key={review.id} className="border-b border-gray-200 pb-8 mb-8 last:border-b-0 last:mb-0 last:pb-0">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center">
                      <Avatar className="h-10 w-10 mr-3">
                        {review.user.avatar ? (
                          <AvatarImage src={review.user.avatar} alt={review.user.name} />
                        ) : (
                          <AvatarFallback>{review.user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                        )}
                      </Avatar>
                      <div>
                        <h4 className="font-medium">{review.user.name}</h4>
                        <p className="text-gray-500 text-sm">{review.date}</p>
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
                            alt={`Review ${review.id} image ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex items-center">
                    <button
                      className={`flex items-center text-sm text-gray-500 hover:text-joy-red ${
                        helpfulClicked.includes(review.id) ? "text-joy-red" : ""
                      }`}
                      onClick={() => handleHelpfulClick(review.id)}
                    >
                      <ThumbsUp className="h-4 w-4 mr-2" />
                      Helpful ({helpfulClicked.includes(review.id) ? review.helpful : review.helpful})
                    </button>
                    
                    {/* Show delete button only if the logged-in user is the review author */}
                    {isLoggedIn && localStorage.getItem("userName") === review.user.name && (
                      <button 
                        className="flex items-center text-sm text-red-500 hover:text-red-700 ml-4"
                        onClick={() => handleDeleteReview(review.id)}
                      >
                        <svg 
                          xmlns="http://www.w3.org/2000/svg" 
                          className="h-4 w-4 mr-2" 
                          fill="none" 
                          viewBox="0 0 24 24" 
                          stroke="currentColor"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth={2} 
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" 
                          />
                        </svg>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetailReviews;
