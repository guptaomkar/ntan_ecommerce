import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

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
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();

  // Check if the product is already in the wishlist
  useEffect(() => {
    setLiked(isInWishlist(product.id));
    setIsLoggedIn(localStorage.getItem("isLoggedIn") === "true");
  }, [isInWishlist, product.id]);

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
    
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    if (liked) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
    
    setLiked(!liked);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={`group ${className}`}
      onClick={handleToggleWishlist}
      aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
    >
      <Heart 
        className={`${sizeMap[size]} ${
          liked 
            ? "fill-red-500 text-red-500" 
            : "fill-transparent text-gray-500 group-hover:text-red-500"
        } transition-colors`} 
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