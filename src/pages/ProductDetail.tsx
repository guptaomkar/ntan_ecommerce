import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  ChevronRight, 
  Heart, 
  Share, 
  ShoppingCart, 
  Truck, 
  Shield, 
  RotateCcw,
  Plus,
  Minus,
  ImageIcon,
  Maximize2,
  X,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductDetailReviews from "@/components/ProductDetailReviews";
import { toast } from "sonner";
import { useCart } from "@/hooks/use-cart";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import WishlistButton from "@/components/WishlistButton";

// Define a unified Product interface
interface Product {
  id: string | number;
  name: string;
  price: number;
  originalPrice?: number;
  description: string;
  category: string;
  images: string[];
  image?: string; // Some products may have a single image property
  defaultImageIndex?: number; // Index of the default image
  colors: string[];
  sizes?: string[]; // Made optional
  variantType?: 'size' | 'weight' | 'screenSize' | 'sizeInches'; // New field
  variants?: string[]; // New field for variant options
  variantImages?: Record<string, Record<string, string[]>>; // Images organized by color and variant
  rating: number;
  reviewCount: number;
  stock: number;
  specifications?: Array<{name: string, value: string}>; // Legacy format
  specificationSections?: Array<{
    title: string, 
    specifications: Array<{name: string, value: string}>
  }>; // New format with sections
}

// Mock product data
const productData: Product = {
  id: 1,
  name: "Stylish Summer Dress",
  price: 59.99,
  originalPrice: 79.99,
  description: "A beautiful and comfortable summer dress made from lightweight, breathable fabric. Perfect for hot days and casual outings. Features a flattering cut and elegant design.",
  category: "Women",
  images: [
    "https://images.unsplash.com/photo-1572804013427-4d7ca7268217?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=765&q=80",
    "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=688&q=80",
    "https://images.unsplash.com/photo-1618932260643-eee4a2f652a6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=780&q=80",
    "https://images.unsplash.com/photo-1618932260643-eee4a2f652a6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=780&q=80"
  ],
  defaultImageIndex: 0,
  colors: ["White", "Blue", "Pink", "Black"],
  sizes: ["XS", "S", "M", "L", "XL"],
  rating: 4.8,
  reviewCount: 0,
  stock: 15,
  specifications: [
    { name: "Material", value: "95% Cotton, 5% Elastane" },
    { name: "Pattern", value: "Solid" },
    { name: "Care", value: "Machine wash cold" },
    { name: "Origin", value: "Imported" }
  ]
};

// Image modal component for fullscreen view
const ImageModal = ({ 
  isOpen, 
  onClose, 
  images, 
  currentIndex 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  images: string[]; 
  currentIndex: number 
}) => {
  const [imageIndex, setImageIndex] = useState(currentIndex);

  // Reset index when modal opens
  useEffect(() => {
    setImageIndex(currentIndex);
  }, [currentIndex, isOpen]);

  if (!isOpen) return null;

  const nextImage = () => {
    setImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <button 
        className="absolute top-4 right-4 text-white"
        onClick={onClose}
      >
        <X className="h-8 w-8" />
      </button>
      
      <div className="px-10 py-5 max-w-7xl w-full">
        <div className="relative aspect-square flex items-center justify-center">
          <img 
            src={images[imageIndex]} 
            alt="Full-size product image" 
            className="max-h-[80vh] max-w-full object-contain"
          />
          
          <button 
            className="absolute left-4 bg-white/20 rounded-full p-2 hover:bg-white/40 transition-colors"
            onClick={prevImage}
          >
            <ChevronRight className="h-8 w-8 rotate-180 text-white" />
          </button>
          
          <button 
            className="absolute right-4 bg-white/20 rounded-full p-2 hover:bg-white/40 transition-colors"
            onClick={nextImage}
          >
            <ChevronRight className="h-8 w-8 text-white" />
          </button>
        </div>
        
        <div className="flex justify-center mt-4 overflow-x-auto py-2">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setImageIndex(idx)}
              className={`mx-2 rounded-lg overflow-hidden border-2 transition-all ${
                idx === imageIndex ? 'border-joy-red' : 'border-transparent hover:border-white'
              }`}
            >
              <img 
                src={img} 
                alt={`Thumbnail ${idx + 1}`} 
                className="h-16 w-16 object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// Description Preview Modal Component
const DescriptionPreviewModal = ({ 
  isOpen, 
  description,
  onClose
}: { 
  isOpen: boolean; 
  description: string;
  onClose: () => void;
}) => {
  if (!isOpen) return null;
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Product Description</DialogTitle>
        </DialogHeader>
        <div className="mt-4 max-h-[60vh] overflow-y-auto">
          <p className="text-gray-700 whitespace-pre-line">{description}</p>
        </div>
        <DialogClose className="absolute top-4 right-4" onClick={onClose}>
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
};

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product>(productData);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors[0]);
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [reviewCount, setReviewCount] = useState(0);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isDescriptionModalOpen, setIsDescriptionModalOpen] = useState(false);
  const { addToCart } = useCart();
  
  // Load product data from localStorage or use mock data
  useEffect(() => {
    if (!id) return;
    
    // Try to load admin-added products from localStorage
    const productsDataString = localStorage.getItem("productsData");
    if (productsDataString) {
      try {
        const productsData = JSON.parse(productsDataString);
        console.log("ProductDetail - Looking for product with ID:", id);
        
        // Find the product with matching ID
        const foundProduct = productsData.find((p: any) => p.id.toString() === id.toString());
        
        if (foundProduct) {
          console.log("ProductDetail - Found product in admin products:", foundProduct);
          
          // Get all images from the product
          let productImages = foundProduct.images || [];
          
          // If no images array but has a single image, create an array with that image
          if (productImages.length === 0 && foundProduct.image) {
            productImages = [foundProduct.image];
          }
          
          // Set initial selected image to default image if available
          const initialSelectedImage = 
            foundProduct.defaultImageIndex !== undefined && 
            foundProduct.defaultImageIndex >= 0 && 
            foundProduct.defaultImageIndex < productImages.length
              ? foundProduct.defaultImageIndex
              : 0;
          
          // Add default values for any missing properties to match our Product interface
          const enrichedProduct: Product = {
            id: foundProduct.id,
            name: foundProduct.name,
            price: foundProduct.price,
            originalPrice: foundProduct.originalPrice,
            description: foundProduct.description || "",
            category: foundProduct.category,
            // Handle both image formats (single image or array of images)
            images: productImages,
            defaultImageIndex: initialSelectedImage,
            colors: foundProduct.colors || ["Default"],
            // Handle the new variant structure
            variantType: foundProduct.variantType,
            variants: foundProduct.variants,
            variantImages: foundProduct.variantImages,
            // Keep backward compatibility with old size structure
            sizes: !foundProduct.variantType && foundProduct.sizes ? foundProduct.sizes : undefined,
            rating: foundProduct.rating || 5,
            reviewCount: 0, // Will be updated from reviews data
            stock: foundProduct.stock || 10,
            specifications: foundProduct.specifications || [],
            specificationSections: foundProduct.specificationSections || []
          };
          
          setProduct(enrichedProduct);
          setSelectedImage(initialSelectedImage);
          
          // Debug logs
          console.log("Product specs:", {
            hasSpecifications: !!enrichedProduct.specifications && enrichedProduct.specifications.length > 0,
            hasSpecificationSections: !!enrichedProduct.specificationSections && enrichedProduct.specificationSections.length > 0,
            specifications: enrichedProduct.specifications,
            specificationSections: enrichedProduct.specificationSections
          });
          
          // Initialize selected variant based on product variant structure
          if (enrichedProduct.variants && enrichedProduct.variants.length > 0) {
            setSelectedVariant(enrichedProduct.variants[0]);
          } else if (enrichedProduct.sizes && enrichedProduct.sizes.length > 0) {
            // Backward compatibility with old size structure
            setSelectedVariant(enrichedProduct.sizes[0]);
          }
          
          // Load reviews count for this product
          loadReviewsCount(id.toString());
          
          return;
        }
      } catch (error) {
        console.error("Error parsing product data from localStorage:", error);
      }
    }
    
    // If we get here, either no product was found or there was an error
    console.log("ProductDetail - Using mock product data");
    loadReviewsCount(id?.toString() || "1");
  }, [id]);
  
  // Load review count from localStorage
  const loadReviewsCount = (productId: string) => {
    try {
      const storedReviews = localStorage.getItem("productReviews");
      if (storedReviews) {
        const allReviews = JSON.parse(storedReviews);
        // Filter reviews for this product only
        const productReviews = allReviews.filter(
          (review: any) => review.productId.toString() === productId
        );
        
        setReviewCount(productReviews.length);
        
        // Also update the product object
        setProduct(prev => ({
          ...prev,
          reviewCount: productReviews.length
        }));
      }
    } catch (error) {
      console.error("Error loading review count:", error);
    }
  };
  
  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  
  // Update selected color and variant when product changes
  useEffect(() => {
    if (product.colors && product.colors.length > 0) {
      setSelectedColor(product.colors[0]);
    }
    
    // Set variant based on product structure
    if (product.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0]);
    } else if (product.sizes && product.sizes.length > 0) {
      setSelectedVariant(product.sizes[0]);
    }
  }, [product]);
  
  // Update product image when color or variant changes
  useEffect(() => {
    // If product has variantImages structure, try to update the displayed image
    if (
      product.variantImages && 
      product.variantImages[selectedColor] && 
      product.variantImages[selectedColor][selectedVariant] &&
      product.variantImages[selectedColor][selectedVariant].length > 0
    ) {
      // Find the image for this color-variant combination in the full product.images array
      const variantImageUrl = product.variantImages[selectedColor][selectedVariant][0];
      const imageIndex = product.images.findIndex(img => img === variantImageUrl);
      if (imageIndex >= 0) {
        setSelectedImage(imageIndex);
      }
    }
  }, [selectedColor, selectedVariant, product.variantImages]);
  
  const handleAddToCart = () => {
    // Check if product is in stock
    if (product.stock <= 0) {
      toast.error(`Sorry, ${product.name} is out of stock`);
      return;
    }
    
    // Check if adding another quantity would exceed stock
    if (quantity > product.stock) {
      toast.error(`Sorry, only ${product.stock} items available in stock`);
      return;
    }
    
    const cartProduct = {
      ...product,
      image: product.images[selectedImage], // Use selected image as the cart display image
      color: selectedColor,
      variant: selectedVariant,
    };
    
    for (let i = 0; i < quantity; i++) {
      addToCart(cartProduct);
    }
    
    toast.success(`Added ${quantity} ${product.name} to your cart!`);
  };
  
  const handleBuyNow = () => {
    handleAddToCart();
    // Navigate to cart page after adding to cart
    window.location.href = '/cart';
  };
  
  const incrementQuantity = () => {
    if (quantity < product.stock) {
      setQuantity(prev => prev + 1);
    }
  };
  
  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };
  
  const openImageModal = () => {
    setIsImageModalOpen(true);
  };
  
  const openDescriptionModal = () => {
    setIsDescriptionModalOpen(true);
  };
  
  const getVariantLabel = () => {
    if (!product.variantType) return "Size";
    
    switch (product.variantType) {
      case "size":
        return "Size";
      case "weight":
        return "Weight";
      case "screenSize":
        return "Screen Size";
      case "sizeInches":
        return "Size (inches)";
      default:
        return "Variant";
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      
      <main className="flex-grow py-6 px-4">
        <div className="container mx-auto">
          {/* Breadcrumbs */}
          {/* <nav className="mb-6 flex items-center text-sm">
            <Link to="/" className="text-gray-500 hover:text-joy-red">Home</Link>
            <ChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <Link to="/shop" className="text-gray-500 hover:text-joy-red">Shop</Link>
            <ChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <Link to={`/category/${product.category.toLowerCase()}`} className="text-gray-500 hover:text-joy-red">
              {product.category}
            </Link>
            <ChevronRight className="h-4 w-4 mx-2 text-gray-400" />
            <span className="text-gray-800 font-medium truncate max-w-[150px]">{product.name}</span>
          </nav> */}
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Product Images */}
            <div className="relative">
              <div className="flex flex-row h-[600px] gap-4">
                {/* Image thumbnails gallery - Vertical on left side */}
                {product.images.length > 1 && (
                  <div className="flex flex-col gap-2 overflow-y-auto h-full w-24">
                    {product.images.map((image, index) => (
                      <button 
                        key={index}
                        className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                          selectedImage === index ? "border-joy-red" : "border-transparent hover:border-gray-300"
                        }`}
                        onClick={() => setSelectedImage(index)}
                      >
                        <img 
                          src={image} 
                          alt={`${product.name} view ${index + 1}`} 
                          className="w-full h-full object-cover object-center"
                        />
                      </button>
                    ))}
                  </div>
                )}
                
                {/* Main image */}
                <div className="flex-1 aspect-square overflow-hidden rounded-2xl relative group">
                  <img 
                    src={product.images[selectedImage]} 
                    alt={product.name} 
                    className="w-full h-full object-cover object-center"
                  />
                  {/* Floating Wishlist Button */}
                  <div className="absolute top-4 right-4 z-10">
                    <WishlistButton 
                      product={{ 
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        // Provide the selected image URL, falling back to a placeholder
                        image: product.images[selectedImage] || "/placeholder.svg" 
                      }} 
                      size="lg" 
                      iconOnly 
                      className="bg-white/80 hover:bg-white rounded-full shadow-md" 
                    />
                  </div>
                  <button 
                    className="absolute bottom-4 right-4 p-2 bg-white/70 rounded-full text-gray-700 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={openImageModal}
                    title="View full size"
                  >
                    <Maximize2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Product Info */}
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
                
                <div className="flex items-center space-x-4 mb-4">
                  <div className="flex items-center">
                    <div className="flex text-yellow-400">
                      {[...Array(5)].map((_, i) => (
                        <svg 
                          key={i} 
                          className={`w-5 h-5 ${i < Math.floor(product.rating) ? "text-yellow-400" : "text-gray-300"}`} 
                          fill="currentColor" 
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <span className="ml-2 text-gray-600 text-sm">{product.rating} ({reviewCount} reviews)</span>
                  </div>
                  {product.stock > 0 ? (
                    <span className="text-green-600 text-sm font-medium">
                      In Stock ({product.stock} available)
                    </span>
                  ) : (
                    <span className="text-red-600 text-sm font-medium">
                      Out of Stock
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-4 mb-6">
                  <span className="text-3xl font-bold text-joy-red">${product.price.toFixed(2)}</span>
                  {product.originalPrice && (
                    <span className="text-gray-500 line-through text-lg">${product.originalPrice.toFixed(2)}</span>
                  )}
                  {product.originalPrice && (
                    <span className="bg-joy-red/10 text-joy-red px-2 py-1 rounded text-sm font-medium">
                      {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                    </span>
                  )}
                </div>
                
                <div className="text-gray-600 mb-2">
                  {/* Show short description (first 150 characters) */}
                  {/* {product.description.length > 150 
                    ? `${product.description.substring(0, 150)}...` 
                    : product.description} */}
                </div>
              </div>
              
              {/* Color Selection */}
              <div>
                <h3 className="font-medium mb-2">Color: <span className="text-gray-600">{selectedColor}</span></h3>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map((color) => (
                    <button 
                      key={color}
                      className={`border px-4 py-2 rounded-full transition-all ${
                        selectedColor === color 
                          ? "border-joy-red bg-joy-red/5 text-joy-red" 
                          : "border-gray-300 hover:border-gray-400"
                      }`}
                      onClick={() => setSelectedColor(color)}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Conditional Variant Selection */}
              {((product.variants && product.variants.length > 0) || (product.sizes && product.sizes.length > 0)) && (
                <div>
                  <h3 className="font-medium mb-2">
                    {getVariantLabel()}: <span className="text-gray-600">{selectedVariant}</span>
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {/* Show new variants if available */}
                    {product.variants && product.variants.map((variant) => (
                      <button 
                        key={variant}
                        className={`border px-4 py-2 rounded-full min-w-[45px] text-center transition-all ${
                          selectedVariant === variant 
                            ? "border-joy-red bg-joy-red/5 text-joy-red" 
                            : "border-gray-300 hover:border-gray-400"
                        }`}
                        onClick={() => setSelectedVariant(variant)}
                      >
                        {variant}
                      </button>
                    ))}
                    
                    {/* Fallback to old sizes if variants not available */}
                    {!product.variants && product.sizes && product.sizes.map((size) => (
                      <button 
                        key={size}
                        className={`border px-4 py-2 rounded-full min-w-[45px] text-center transition-all ${
                          selectedVariant === size
                            ? "border-joy-red bg-joy-red/5 text-joy-red" 
                            : "border-gray-300 hover:border-gray-400"
                        }`}
                        onClick={() => setSelectedVariant(size)}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Quantity */}
              <div>
                <h3 className="font-medium mb-2">Quantity:</h3>
                <div className="flex items-center border border-gray-300 rounded-full w-fit">
                  <button 
                    onClick={decrementQuantity}
                    className="px-3 py-2 text-gray-600 hover:text-joy-red disabled:opacity-50"
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="px-4 font-medium">{quantity}</span>
                  <button 
                    onClick={incrementQuantity}
                    className="px-3 py-2 text-gray-600 hover:text-joy-red disabled:opacity-50"
                    disabled={quantity >= product.stock}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {product.stock < 10 && product.stock > 0 && (
                  <p className="text-amber-600 text-xs mt-1">
                    Only {product.stock} left in stock
                  </p>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mt-8">
                <Button 
                  className="btn-joy flex-1"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="mr-2 h-5 w-5" /> Add to Cart
                </Button>
                <Button
                  className="bg-black text-white hover:bg-black/90 flex-1 font-semibold py-2 px-6 rounded-full transition-all duration-300 shadow-md hover:shadow-lg"
                  onClick={handleBuyNow}
                  disabled={product.stock <= 0}
                >
                  Buy Now
                </Button>
                <Button
                  variant="outline"
                  className="sm:flex-none"
                >
                  <Heart className="h-5 w-5" />
                </Button>
                <Button
                  variant="outline"
                  className="sm:flex-none"
                >
                  <Share className="h-5 w-5" />
                </Button>
              </div>
              
              {/* Benefits */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-gray-200 pt-6 mt-6">
                <div className="flex items-center">
                  <Truck className="h-5 w-5 text-joy-red mr-2" />
                  <span className="text-sm">Free Shipping</span>
                </div>
                <div className="flex items-center">
                  <Shield className="h-5 w-5 text-joy-red mr-2" />
                  <span className="text-sm">Secure Payment</span>
                </div>
                <div className="flex items-center">
                  <RotateCcw className="h-5 w-5 text-joy-red mr-2" />
                  <span className="text-sm">Easy Returns</span>
                </div>
              </div>
            </div>
          </div>
          
              {/* Product Description */}
              <div className="mt-16">
                <h2 className="text-2xl font-bold mb-6">Product Description</h2>
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-gray-700 whitespace-pre-line">{product.description}</p>
                </div>
              </div>
              
          {/* Specifications */}
          <div className="mt-16">
            <h2 className="text-2xl font-bold mb-6">Product Specifications</h2>
            
            {/* New format with sections */}
            {product.specificationSections && product.specificationSections.length > 0 ? (
              <div className="space-y-8">
                {product.specificationSections.map((section, sectionIndex) => (
                  <div key={sectionIndex} className="border rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-6 py-4 border-b">
                      <h3 className="text-lg font-medium text-gray-900">{section.title}</h3>
                    </div>
                    <div className="divide-y divide-gray-200">
                      {section.specifications.map((spec, specIndex) => (
                        <div key={specIndex} className="px-6 py-4 flex flex-wrap">
                          <span className="font-medium w-full sm:w-1/3">{spec.name}</span>
                          <span className="text-gray-600 w-full sm:w-2/3">{spec.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : product.specifications && product.specifications.length > 0 ? (
              /* Legacy format */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {product.specifications.map((spec, index) => (
                  <div key={index} className="border-b border-gray-200 pb-4 flex">
                    <span className="font-medium min-w-[120px]">{spec.name}:</span>
                    <span className="text-gray-600">{spec.value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 p-6 rounded-lg text-center text-gray-500">
                No specifications available for this product.
              </div>
            )}
          </div>
          
          {/* Product Reviews */}
          <ProductDetailReviews />
        </div>
      </main>
      
      {/* Fullscreen Image Modal */}
      <ImageModal 
        isOpen={isImageModalOpen} 
        onClose={() => setIsImageModalOpen(false)} 
        images={product.images} 
        currentIndex={selectedImage}
      />
      
      {/* Description Preview Modal */}
      <DescriptionPreviewModal
        isOpen={isDescriptionModalOpen}
        description={product.description}
        onClose={() => setIsDescriptionModalOpen(false)}
      />
      
      <Footer />
    </div>
  );
};

export default ProductDetail;
