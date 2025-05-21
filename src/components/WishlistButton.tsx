import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface WishlistButtonProps {
  product: {
    id: string | number;
    name: string;
    price: number;
    image: string;
    [key: string]: any;
  };
  size?: "sm" | "md" | "lg";
  className?: string;
  iconOnly?: boolean;
}

const WishlistButton = ({ 
  product, 
  size = "md", 
  className = "", 
  iconOnly = false 
}: WishlistButtonProps) => {
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const [liked, setLiked] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();

  // Check if the product is already in the wishlist
  useEffect(() => {
    if (product && product.id) {
      setLiked(isInWishlist(product.id));
    }
    setIsLoggedIn(localStorage.getItem("isLoggedIn") === "true");
  }, [isInWishlist, product?.id]);

  // Size mapping for the heart icon
  const sizeMap = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6"
  };

  // Handle the wishlist toggle
  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!product || !product.id) {
      toast.error("Invalid product");
      return;
    }
    
    if (!isLoggedIn) {
      toast.error("Please log in to manage your wishlist.");
      navigate("/login");
      return;
    }

    // Start animation
    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 300); // Reset animation after 300ms

    if (liked) {
      removeFromWishlist(product.id);
      toast.success(`${product.name} removed from wishlist`);
    } else {
      addToWishlist(product);
      toast.success(`${product.name} added to wishlist`);
    }
    
    setLiked(!liked);
  };

  return (
    <Button
      variant="ghost"
      size={iconOnly ? "icon" : "default"}
      className={`group transition-transform duration-300 ease-in-out ${isAnimating ? 'scale-125' : 'scale-100'} ${className}`}
      onClick={handleToggleWishlist}
      aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
    >
      <Heart 
        className={`${sizeMap[size]} ${liked ? "fill-red-500 text-red-500" : "fill-transparent text-gray-500 group-hover:text-red-500"} transition-colors`} 
      />
      {!iconOnly && (
        <span className={`ml-2 ${liked ? "text-red-500" : "text-gray-500"}`}>
          {liked ? "Saved" : "Save"}
        </span>
      )}
    </Button>
  );
};

export default WishlistButton; 