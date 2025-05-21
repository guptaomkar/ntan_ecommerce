import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import WishlistButton from "./WishlistButton";

export interface Product {
  id: string | number;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: string;
  categoryId?: string;
  tags?: string[];
  isSale?: boolean;
  isNew?: boolean;
  rating: number;
}

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
}

const ProductCard = ({ product, onAddToCart }: ProductCardProps) => {
  const { id, name, price, originalPrice, image, category, isSale, isNew, rating } = product;
  
  const discount = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  
  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onAddToCart) {
      onAddToCart(product);
    }
  };
  
  return (
    <div className="card-joy group h-full flex flex-col">
      <div className="relative overflow-hidden">
        <Link to={`/product/${id}`}>
          <img 
            src={image} 
            alt={name} 
            className="w-full h-64 object-cover object-center group-hover:scale-105 transition-transform duration-300"
          />
        </Link>
        
        {/* Sale or New Badge */}
        <div className="absolute top-2 left-2 flex flex-col gap-2">
          {isSale && (
            <Badge variant="sale">
              {discount}% OFF
            </Badge>
          )}
          {isNew && (
            <Badge variant="new">NEW</Badge>
          )}
        </div>
        
        {/* Wishlist Button */}
        <div className="absolute top-2 right-2">
          <WishlistButton 
            product={product} 
            size="sm" 
            iconOnly 
            className="bg-white/80 backdrop-blur-sm p-1.5 rounded-full shadow-md hover:bg-white"
          />
        </div>
        
        {/* Quick Add Button - Now with hover animation */}
        {onAddToCart && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/70 py-3 px-4 opacity-0 group-hover:opacity-100 translate-y-full group-hover:translate-y-0 transition-all duration-300">
            <Button 
              onClick={handleQuickAdd}
              className="w-full bg-joy-red hover:bg-joy-red/90 text-white font-semibold rounded-full"
            >
              Add to Cart
            </Button>
          </div>
        )}
      </div>
      
      <div className="p-4 flex-grow flex flex-col">
        <span className="text-sm text-gray-500 mb-1">{category}</span>
        <Link to={`/product/${id}`} className="hover:text-joy-red">
          <h3 className="font-medium text-lg mb-2 line-clamp-2">{name}</h3>
        </Link>
        
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center">
            {originalPrice ? (
              <div className="flex items-center gap-2">
                <span className="font-bold text-joy-red">${price.toFixed(2)}</span>
                <span className="text-gray-500 line-through text-sm">${originalPrice.toFixed(2)}</span>
              </div>
            ) : (
              <span className="font-bold">${price.toFixed(2)}</span>
            )}
          </div>
          
          {/* Star Rating */}
          <div className="flex items-center">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <svg 
                  key={i} 
                  className={`w-4 h-4 ${i < rating ? "text-yellow-400" : "text-gray-300"}`} 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
