import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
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

// Shimmer Loading Components
const ShimmerBox = ({ className = "", children }: { className?: string; children?: React.ReactNode }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${className}`}>
    {children}
  </div>
);

const ProductImageShimmer = () => (
  <div className="sticky-product-images lg:max-h-[calc(100vh-2rem)] lg:overflow-hidden order-1 lg:order-none lg:pr-6">
    {/* Main Image Shimmer */}
    <div className="mb-4 aspect-square relative overflow-hidden rounded-xl border border-gray-200 lg:max-h-[60vh] lg:aspect-auto">
      <ShimmerBox className="w-full h-full" />
    </div>
    
    {/* Thumbnail Gallery Shimmer */}
    <div className="grid grid-cols-5 gap-2 lg:max-h-[30vh] lg:overflow-y-auto product-detail-scroll">
      {Array.from({ length: 5 }).map((_, idx) => (
        <ShimmerBox key={idx} className="aspect-square rounded-md" />
      ))}
    </div>
  </div>
);

const ProductInfoShimmer = () => (
  <div className="lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pl-6 product-detail-scroll order-2 lg:order-none">
    <div className="product-info-section space-y-6">
      {/* Product Name Shimmer */}
      <ShimmerBox className="h-8 w-3/4" />
      
      {/* Rating Shimmer */}
      <div className="flex items-center gap-2">
        <ShimmerBox className="h-4 w-24" />
        <ShimmerBox className="h-4 w-16" />
      </div>
      
      {/* Price Shimmer */}
      <div className="space-y-2">
        <ShimmerBox className="h-8 w-32" />
        <ShimmerBox className="h-4 w-40" />
      </div>
      
      {/* Description Shimmer */}
      <div className="space-y-2">
        <ShimmerBox className="h-5 w-24" />
        <ShimmerBox className="h-4 w-full" />
        <ShimmerBox className="h-4 w-full" />
        <ShimmerBox className="h-4 w-2/3" />
      </div>
      
      {/* Stock Status Shimmer */}
      <ShimmerBox className="h-5 w-20" />
      
      {/* Color Selection Shimmer */}
      <div className="space-y-3">
        <ShimmerBox className="h-5 w-16" />
        <div className="flex gap-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <ShimmerBox key={idx} className="h-10 w-16" />
          ))}
        </div>
      </div>
      
      {/* Size/Variant Selection Shimmer */}
      <div className="space-y-3">
        <ShimmerBox className="h-5 w-16" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <ShimmerBox key={idx} className="h-10 w-12" />
          ))}
        </div>
      </div>
      
      {/* Quantity Shimmer */}
      <div className="space-y-3">
        <ShimmerBox className="h-5 w-20" />
        <ShimmerBox className="h-10 w-32" />
      </div>
      
      {/* Action Buttons Shimmer */}
      <div className="flex gap-4">
        <ShimmerBox className="h-11 w-32" />
        <ShimmerBox className="h-11 w-24" />
        <ShimmerBox className="h-11 w-11" />
        <ShimmerBox className="h-11 w-11" />
      </div>
      
      {/* Shipping Info Shimmer */}
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <ShimmerBox className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="flex-1 space-y-1">
              <ShimmerBox className="h-4 w-24" />
              <ShimmerBox className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
      
      {/* Specifications Shimmer */}
      <div className="mt-16 space-y-6">
        <ShimmerBox className="h-8 w-40" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="py-2 grid grid-cols-2 gap-4">
              <ShimmerBox className="h-4" />
              <ShimmerBox className="h-4" />
            </div>
          ))}
        </div>
      </div>
      
      {/* Reviews Shimmer */}
      <div className="mt-16 space-y-6">
        <ShimmerBox className="h-8 w-32" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <div className="flex items-center gap-2">
                <ShimmerBox className="h-4 w-16" />
                <ShimmerBox className="h-4 w-24" />
              </div>
              <ShimmerBox className="h-4 w-full" />
              <ShimmerBox className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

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
  variantImages?: Record<string, Record<string, string[]>> | Array<{color: string, variant: string, images: string[]}>; // Support both formats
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
  name: "Loading..",
  price: 0.00,
  originalPrice: 0.00,
  description: "Fetching..",
  category: "Fetching..",
  images: [
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E"
  ],
  defaultImageIndex: 0,
  colors: ["White", "Blue"],
  sizes: ["S", "M", "L", "XL"],
  rating: 0.0,
  reviewCount: 0,
  stock: 0,
  specifications: [
    { name: "loading", value: "fetching" },
    { name: "loading", value: "fetching" },
    { name: "loading", value: "fetching" },
    { name: "loading", value: "fetching" }
  ]
};

// Image Modal component for full-screen image viewing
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
  const [activeIndex, setActiveIndex] = useState(currentIndex);
  
  useEffect(() => {
    setActiveIndex(currentIndex);
  }, [currentIndex]);
  
  const nextImage = () => {
    setActiveIndex((prev) => (prev + 1) % images.length);
  };
  
  const prevImage = () => {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };
  
  if (!isOpen) return null;
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="p-0 max-w-screen-lg w-[95vw] h-auto overflow-hidden">
        <div className="relative w-full h-full">
          {/* <div className="absolute top-4 right-4 z-50">
            <DialogClose className="rounded-full p-2 bg-black/50 text-white hover:bg-black/70">
              <X className="h-6 w-6" />
            </DialogClose>
          </div> */}
          
          <div className="flex flex-col items-center justify-center p-4 bg-white">
            <div className="w-full flex items-center justify-center" style={{ maxHeight: 'calc(80vh - 100px)' }}>
              {images.length > 0 ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  {images.length > 1 && (
                    <button 
                      onClick={prevImage}
                      className="absolute left-2 z-10 bg-black/40 hover:bg-black/60 text-white rounded-full p-2 transition-colors"
                      aria-label="Previous image"
                    >
                      <ChevronRight className="h-6 w-6 rotate-180" />
                    </button>
                  )}
                  
                  <img
                    src={images[activeIndex]}
                    alt="Product"
                    className="max-h-full max-w-full object-contain"
                    style={{ maxHeight: 'calc(80vh - 100px)' }}
                  />
                  
                  {images.length > 1 && (
                    <button 
                      onClick={nextImage}
                      className="absolute right-2 z-10 bg-black/40 hover:bg-black/60 text-white rounded-full p-2 transition-colors"
                      aria-label="Next image"
                    >
                      <ChevronRight className="h-6 w-6" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-white">
                  <ImageIcon className="h-24 w-24 mb-4" />
                  <p>No image available</p>
                </div>
              )}
            </div>
            
            {images.length > 1 && (
              <div className="flex items-center justify-center mt-4 space-x-2 w-full">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveIndex(idx)}
                    className={`w-3 h-3 rounded-full ${
                      idx === activeIndex ? "bg-white" : "bg-white/50"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Description Preview Modal
const DescriptionPreviewModal = ({ 
  isOpen, 
  description,
  onClose
}: { 
  isOpen: boolean; 
  description: string;
  onClose: () => void;
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-screen-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Product Description</DialogTitle>
        </DialogHeader>
        <div className="mt-4 prose max-w-none">
          {description.split('\n').map((paragraph, idx) => (
            <p key={idx} className="mb-4 text-gray-700">
              {paragraph}
            </p>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product>(productData);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors[0]);
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [reviewCount, setReviewCount] = useState(0);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isDescriptionModalOpen, setIsDescriptionModalOpen] = useState(false);
  const { addToCart } = useCart();
  const navigate = useNavigate();
  
  // Log product ID for debugging
  useEffect(() => {
    console.log(`ProductDetail - Current product ID from URL: ${id}, type: ${typeof id}`);
    if (!id) {
      console.log("ProductDetail - Warning: No product ID provided in URL params");
    }
  }, [id]);
  
  // Fix for loadReviewsCount linter errors by implementing a new function
  const fetchAndUpdateReviewCount = async (productId: string) => {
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
    }  };
  
  // Update calls to loadReviewsCount with the new function
  useEffect(() => {
    if (!id) {
      console.log("ProductDetail - No product ID provided, using mock data");
      setProduct(productData);
      setIsLoading(false);
      return;
    }
      const fetchProductFromAPI = async () => {
      try {
        setIsLoading(true);
        console.log("ProductDetail - Fetching product with ID:", id);
        
        // Simulate minimum loading time for better UX
        const fetchPromise = fetch(`/api/products/${id}`);
        const minLoadingTime = new Promise(resolve => setTimeout(resolve, 800));
        
        // Wait for both the API call and minimum loading time
        const [response] = await Promise.all([fetchPromise, minLoadingTime]);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch product: ${response.status}`);
        }
        
        const productData = await response.json();
        console.log("ProductDetail - Product data from API:", productData);
        
        if (!productData) {
          console.error("Product not found in API");
          // Fall back to localStorage only if API fails
          loadFromLocalStorage();
          return;
        }
        
        // Get all images from the product
        let productImages = productData.images || [];
        
        // If no images array but has a single image, create an array with that image
        if (productImages.length === 0 && productData.image) {
          productImages = [productData.image];
        }
        
        // Set initial selected image to default image if available
        const initialSelectedImage = 
          productData.defaultImageIndex !== undefined && 
          productData.defaultImageIndex >= 0 && 
          productData.defaultImageIndex < productImages.length
            ? productData.defaultImageIndex
            : 0;
        
        // Add default values for any missing properties to match our Product interface
        const enrichedProduct: Product = {
          id: productData._id || productData.id,
          name: productData.name,
          price: productData.price,
          originalPrice: productData.originalPrice,
          description: productData.description || "",
          category: productData.category,
          images: productImages,
          defaultImageIndex: initialSelectedImage,
          colors: productData.colors || ["Default"],
          variantType: productData.variantType,
          variants: productData.variants,
          variantImages: productData.variantImages,
          sizes: !productData.variantType && productData.sizes ? productData.sizes : undefined,
          rating: productData.rating || 5,
          reviewCount: productData.numReviews || 0,
          stock: productData.stock || 10,
          specifications: productData.specifications || [],
          specificationSections: productData.specificationSections || []
        };
          setProduct(enrichedProduct);
        setSelectedImage(initialSelectedImage);
        
        // Initialize selected variant based on product variant structure
        if (enrichedProduct.variants && enrichedProduct.variants.length > 0) {
          setSelectedVariant(enrichedProduct.variants[0]);
        } else if (enrichedProduct.sizes && enrichedProduct.sizes.length > 0) {
          setSelectedVariant(enrichedProduct.sizes[0]);
        }
        
        // Load reviews count for this product
        fetchAndUpdateReviewCount(id.toString());
        
        // Set loading to false after successful fetch
        setIsLoading(false);
        
      } catch (error) {
        console.error("Error fetching product from API:", error);
        // Fall back to localStorage only if API fails
        loadFromLocalStorage();
      }
    };
    
    const loadFromLocalStorage = () => {
      // Fall back to localStorage
      try {
        const productsDataString = localStorage.getItem("productsData");
        if (productsDataString) {
          const productsData = JSON.parse(productsDataString);
          console.log("ProductDetail - Looking for product in localStorage with ID:", id);
          
          // Find the product with matching ID - try both _id and id
          const foundProduct = productsData.find((p: any) => {
            if (!p) return false;
            
            // Check for both MongoDB _id and regular id
            const productId = p._id || p.id;
            
            return productId && productId.toString() === id.toString();
          });
          
          if (foundProduct) {
            console.log("ProductDetail - Found product in localStorage:", foundProduct);
            
            // Get all images from the product
            let productImages = foundProduct.images || [];
            
            // If no images array but has a single image, create an array with that image
            if (productImages.length === 0 && foundProduct.image) {
              productImages = [foundProduct.image];
            }
              // Set initial selected image to default image if available
            const initialSelectedImage =              foundProduct.defaultImageIndex !== undefined && 
              foundProduct.defaultImageIndex >= 0 && 
              foundProduct.defaultImageIndex < productImages.length
                ? foundProduct.defaultImageIndex
                : 0;
            
            // Add default values for any missing properties to match our Product interface
            const enrichedProduct: Product = {
              id: foundProduct._id || foundProduct.id,
              name: foundProduct.name,
              price: foundProduct.price,
              originalPrice: foundProduct.originalPrice,
              description: foundProduct.description || "",
              category: foundProduct.category,
              images: productImages,
              defaultImageIndex: initialSelectedImage,
              colors: foundProduct.colors || ["Default"],
              variantType: foundProduct.variantType,
              variants: foundProduct.variants,
              variantImages: foundProduct.variantImages,
              sizes: !foundProduct.variantType && foundProduct.sizes ? foundProduct.sizes : undefined,
              rating: foundProduct.rating || 5,
              reviewCount: 0, 
              stock: foundProduct.stock || 10,
              specifications: foundProduct.specifications || [],
              specificationSections: foundProduct.specificationSections || []
            };
            
            setProduct(enrichedProduct);
            setSelectedImage(initialSelectedImage);
            
            // Initialize selected variant based on product variant structure
            if (enrichedProduct.variants && enrichedProduct.variants.length > 0) {
              setSelectedVariant(enrichedProduct.variants[0]);
            } else if (enrichedProduct.sizes && enrichedProduct.sizes.length > 0) {
              setSelectedVariant(enrichedProduct.sizes[0]);
            }
              // Load reviews count for this product
            fetchAndUpdateReviewCount(id.toString());
            setIsLoading(false);
            return;
          }
        }
      } catch (error) {
        console.error("Error parsing product data from localStorage:", error);
      }
      
      // If we get here, either no product was found or there was an error
      console.log("ProductDetail - Using mock product data");
      setProduct(productData);
      fetchAndUpdateReviewCount(id?.toString() || "1");
      setIsLoading(false);    };
    
    // First try to fetch from API
    fetchProductFromAPI();
    
  }, [id]);
  
  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  
  // Update selected color and variant when product changes
  useEffect(() => {
    if (product.colors && product.colors.length > 0 && !selectedColor) {
      console.log("🔧 Initializing color:", product.colors[0]);
      setSelectedColor(product.colors[0]);
    }
    
    // Set variant based on product structure
    if (!selectedVariant) {
      if (product.variants && product.variants.length > 0) {
        console.log("🔧 Initializing variant:", product.variants[0]);
        setSelectedVariant(product.variants[0]);
      } else if (product.sizes && product.sizes.length > 0) {
        console.log("🔧 Initializing size:", product.sizes[0]);
        setSelectedVariant(product.sizes[0]);
      }
    }
  }, [product, selectedColor, selectedVariant]);  // Update product image when color or variant changes
  useEffect(() => {
    // Skip updates if product isn't fully loaded yet
    if (!product || !product.images || product.images.length === 0) {
      return;
    }
    
    // Skip if we don't have a selected color and variant
    if (!selectedColor || !selectedVariant) {
      return;
    }
    
    // IMPORTANT: Skip automatic image switching if we only have one color and one variant
    // This prevents interference with manual image selection via thumbnails
    const variants = product.variants || product.sizes || [];
    const hasMultipleColors = product.colors && product.colors.length > 1;
    const hasMultipleVariants = variants.length > 1;
    
    if (!hasMultipleColors && !hasMultipleVariants) {
      console.log("ℹ️ Single color/variant product - skipping automatic image switching to preserve manual selection");
      return;
    }
    
    // Debug logs for troubleshooting
    console.log("🔍 Image switching triggered:", { selectedColor, selectedVariant });
    console.log("📸 Product images array length:", product.images.length);
    console.log("🗂️ Product variant images structure:", product.variantImages);
    
    let foundImageIndex = -1;
    
    // STRATEGY 1: Use the variantImages structure if available
    if (product.variantImages) {
      if (Array.isArray(product.variantImages) && product.variantImages.length > 0) {
        console.log("📋 Using variantImages array structure for image matching");
        
        // Find matching color and variant in array format
        const matchingVariant = product.variantImages.find(variantImg => 
          variantImg.color?.toLowerCase().trim() === selectedColor.toLowerCase().trim() &&
          variantImg.variant?.toLowerCase().trim() === selectedVariant.toLowerCase().trim()
        );
        
        if (matchingVariant && matchingVariant.images && matchingVariant.images.length > 0) {
          const variantImageUrl = matchingVariant.images[0];
          console.log("🎯 Found exact variant image URL in array:", variantImageUrl);
          
          foundImageIndex = product.images.findIndex(img => img === variantImageUrl);
          if (foundImageIndex >= 0) {
            console.log("✅ SUCCESS: Exact variant match in array at index", foundImageIndex);
          }
        }
      } else if (typeof product.variantImages === 'object' && Object.keys(product.variantImages).length > 0) {
        console.log("📋 Using variantImages object structure for image matching");
        
        // Try exact color + variant match in object format
        if (
          product.variantImages[selectedColor] && 
          product.variantImages[selectedColor][selectedVariant] &&
          Array.isArray(product.variantImages[selectedColor][selectedVariant]) &&
          product.variantImages[selectedColor][selectedVariant].length > 0
        ) {
          const variantImages = product.variantImages[selectedColor][selectedVariant];
          const variantImageUrl = variantImages[0];
          console.log("🎯 Found exact variant image URL in object:", variantImageUrl);
          
          foundImageIndex = product.images.findIndex(img => img === variantImageUrl);
          if (foundImageIndex >= 0) {
            console.log("✅ SUCCESS: Exact variant match in object at index", foundImageIndex);
          }
        }
        
        // Try case-insensitive matching if exact match failed
        if (foundImageIndex === -1) {
          const normalizedSelectedColor = selectedColor.toLowerCase().trim();
          const normalizedSelectedVariant = selectedVariant.toLowerCase().trim();
          
          const colorKeys = Object.keys(product.variantImages);
          const matchingColorKey = colorKeys.find(colorKey => 
            colorKey.toLowerCase().trim() === normalizedSelectedColor
          );
          
          if (matchingColorKey) {
            const colorVariants = product.variantImages[matchingColorKey];
            if (colorVariants && typeof colorVariants === 'object') {
              const variantKeys = Object.keys(colorVariants);
              const matchingVariantKey = variantKeys.find(variantKey => 
                variantKey.toLowerCase().trim() === normalizedSelectedVariant
              );
              
              if (matchingVariantKey && Array.isArray(colorVariants[matchingVariantKey]) && colorVariants[matchingVariantKey].length > 0) {
                const matchedImageUrl = colorVariants[matchingVariantKey][0];
                foundImageIndex = product.images.findIndex(img => img === matchedImageUrl);
                
                if (foundImageIndex >= 0) {
                  console.log("✅ SUCCESS: Case-insensitive match in object at index", foundImageIndex);
                }
              }
              
              // Try first variant for this color if specific variant not found
              if (foundImageIndex === -1) {
                const anyVariant = variantKeys[0];
                if (anyVariant && Array.isArray(colorVariants[anyVariant]) && colorVariants[anyVariant].length > 0) {
                  const colorImageUrl = colorVariants[anyVariant][0];
                  foundImageIndex = product.images.findIndex(img => img === colorImageUrl);
                  
                  if (foundImageIndex >= 0) {
                    console.log("✅ SUCCESS: Color fallback in object at index", foundImageIndex);
                  }
                }
              }
            }
          }
        }
      }
    }
    
    // STRATEGY 2: Matrix-based positioning (most reliable for systematic image organization)
    if (foundImageIndex === -1 && product.colors && (product.variants || product.sizes)) {
      const variants = product.variants || product.sizes || [];
      const colorIndex = product.colors.findIndex(c => 
        c.toLowerCase().trim() === selectedColor.toLowerCase().trim()
      );
      const variantIndex = variants.findIndex(v => 
        v.toLowerCase().trim() === selectedVariant.toLowerCase().trim()
      );
      
      if (colorIndex >= 0 && variantIndex >= 0) {
        // Calculate position based on color-variant matrix
        const calculatedIndex = (colorIndex * variants.length) + variantIndex;
        if (calculatedIndex >= 0 && calculatedIndex < product.images.length) {
          foundImageIndex = calculatedIndex;
          console.log("✅ SUCCESS: Matrix-based color-variant match at index", foundImageIndex, `(color ${colorIndex} × ${variants.length} variants + variant ${variantIndex})`);
        }
      }
    }
    
    // STRATEGY 3: Position-based matching (color index only)
    if (foundImageIndex === -1 && product.colors) {
      const colorIndex = product.colors.findIndex(c => 
        c.toLowerCase().trim() === selectedColor.toLowerCase().trim()
      );
      
      if (colorIndex >= 0 && colorIndex < product.images.length) {
        foundImageIndex = colorIndex;
        console.log("✅ SUCCESS: Position-based color match at index", foundImageIndex);
      }
    }
    
    // STRATEGY 4: Combined color + variant matching in image URLs
    if (foundImageIndex === -1) {
      const normalizedColor = selectedColor.toLowerCase().trim();
      const normalizedVariant = selectedVariant.toLowerCase().trim();
      
      foundImageIndex = product.images.findIndex(img => {
        const imgLower = img.toLowerCase();
        
        // Check for both color and variant in the same image URL
        const hasColorMatch = imgLower.includes(normalizedColor) || 
                             (normalizedColor === 'black' && (imgLower.includes('blk') || imgLower.includes('black'))) ||
                             (normalizedColor === 'white' && (imgLower.includes('wht') || imgLower.includes('white'))) ||
                             (normalizedColor === 'blue' && (imgLower.includes('blu') || imgLower.includes('blue'))) ||
                             (normalizedColor === 'red' && imgLower.includes('red')) ||
                             (normalizedColor === 'green' && imgLower.includes('green')) ||
                             (normalizedColor === 'golden' && (imgLower.includes('gold') || imgLower.includes('golden')));
        
        const hasVariantMatch = imgLower.includes(normalizedVariant) || 
                               // Weight patterns: 200g, 200gm, 200gram, 230g, etc.
                               (normalizedVariant.includes('200') && (/200(g|gm|gram|ml)/i.test(imgLower))) ||
                               (normalizedVariant.includes('230') && (/230(g|gm|gram|ml)/i.test(imgLower))) ||
                               (normalizedVariant.includes('240') && (/240(g|gm|gram|ml)/i.test(imgLower))) ||
                               // Size patterns
                               (normalizedVariant === 'm' && /\bm\b/i.test(imgLower)) ||
                               (normalizedVariant === 'l' && /\bl\b/i.test(imgLower)) ||
                               (normalizedVariant === 'xl' && imgLower.includes('xl'));
        
        return hasColorMatch && hasVariantMatch;
      });
      
      if (foundImageIndex >= 0) {
        console.log("✅ SUCCESS: Combined color+variant URL match at index", foundImageIndex);
      }
    }
    
    // STRATEGY 5: Color-only matching in URLs
    if (foundImageIndex === -1) {
      const normalizedColor = selectedColor.toLowerCase().trim();
      foundImageIndex = product.images.findIndex(img => {
        const imgLower = img.toLowerCase();
        return imgLower.includes(normalizedColor) || 
               (normalizedColor === 'black' && (imgLower.includes('blk') || imgLower.includes('black'))) ||
               (normalizedColor === 'white' && (imgLower.includes('wht') || imgLower.includes('white'))) ||
               (normalizedColor === 'blue' && (imgLower.includes('blu') || imgLower.includes('blue'))) ||
               (normalizedColor === 'red' && imgLower.includes('red')) ||
               (normalizedColor === 'green' && imgLower.includes('green')) ||
               (normalizedColor === 'golden' && (imgLower.includes('gold') || imgLower.includes('golden')));
      });
      
      if (foundImageIndex >= 0) {
        console.log("✅ SUCCESS: Color-only URL match at index", foundImageIndex);
      }
    }
    
    // STRATEGY 6: Variant-only matching in URLs
    if (foundImageIndex === -1) {
      const normalizedVariant = selectedVariant.toLowerCase().trim();
      foundImageIndex = product.images.findIndex(img => {
        const imgLower = img.toLowerCase();
        return imgLower.includes(normalizedVariant) || 
               // Weight patterns
               (normalizedVariant.includes('200') && (/200(g|gm|gram|ml)/i.test(imgLower))) ||
               (normalizedVariant.includes('230') && (/230(g|gm|gram|ml)/i.test(imgLower))) ||
               (normalizedVariant.includes('240') && (/240(g|gm|gram|ml)/i.test(imgLower))) ||
               // Size patterns
               (normalizedVariant === 'm' && /\bm\b/i.test(imgLower)) ||
               (normalizedVariant === 'l' && /\bl\b/i.test(imgLower)) ||
               (normalizedVariant === 'xl' && imgLower.includes('xl'));
      });
      
      if (foundImageIndex >= 0) {
        console.log("✅ SUCCESS: Variant-only URL match at index", foundImageIndex);
      }
    }
    
    // Apply the found image index if any strategy succeeded
    if (foundImageIndex >= 0 && foundImageIndex !== selectedImage) {
      console.log("🖼️ Setting image to index:", foundImageIndex);
      setSelectedImage(foundImageIndex);
    } else if (foundImageIndex === -1) {
      console.log("⚠️ No matching image found for:", { selectedColor, selectedVariant });
      console.log("📋 Available image URLs:", product.images.map((img, idx) => `${idx}: ${img.substring(0, 50)}...`));
      // Don't change the image if no match is found - keep current selection
    }
    
  }, [selectedColor, selectedVariant, product.images, product.variantImages, product.colors, product.variants, product.sizes, selectedImage]);
  
  const handleAddToCart = () => {
    // Check if product is in stock
    if (product.stock <= 0) {
      return;
    }
    
    // Check if adding another quantity would exceed stock
    if (quantity > product.stock) {
      return;
    }
    
    const cartProduct = {
      ...product,
      image: product.images[selectedImage], // Use selected image as the cart display image
      selectedColor: selectedColor,
      selectedSize: selectedVariant,
    };
    
    addToCart(cartProduct, quantity);
    
    toast.success(`Added ${quantity} ${product.name} to your cart!`);
  };
  
  const handleBuyNow = () => {
    // Check if product is in stock
    if (product.stock <= 0) {
      return;
    }
    
    // Check if adding another quantity would exceed stock
    if (quantity > product.stock) {
      return;
    }
    
    // Create a dedicated Buy Now item with all necessary details
    const buyNowProduct = {
      id: product.id,
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: quantity,
      image: product.images[selectedImage],
      selectedColor: selectedColor,
      selectedSize: selectedVariant,
      description: product.description,
      category: product.category
    };
    
    // Store the Buy Now product in sessionStorage
    try {
      sessionStorage.setItem('buyNowProduct', JSON.stringify(buyNowProduct));
      console.log('Buy Now product stored in session:', buyNowProduct);
      
      // Show success message
      toast.success("Proceeding to checkout...");
      
      // Navigate directly to checkout with a special flag
      navigate('/checkout?buyNow=true');
    } catch (error) {
      console.error("Error storing Buy Now product:", error);
      toast.error("Failed to process your request. Please try again.");
    }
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
  
  // Test function for manual image switching validation
  const testImageSwitching = () => {
    console.log("🧪 Testing image switching with current data:");
    console.log("Colors:", product.colors);
    console.log("Variants:", product.variants || product.sizes);
    console.log("Images count:", product.images.length);
    console.log("VariantImages structure:", product.variantImages);
    
    if (product.colors && (product.variants || product.sizes)) {
      const variants = product.variants || product.sizes || [];
      console.log("Expected image matrix:");
      product.colors.forEach((color, colorIdx) => {
        variants.forEach((variant, variantIdx) => {
          const calculatedIndex = (colorIdx * variants.length) + variantIdx;
          console.log(`${color} + ${variant} = Image ${calculatedIndex} (if available)`);
        });
      });
    }
  };
  
  const renderSpecifications = () => {
    // If we have the new specificationSections format, use that
    if (product.specificationSections && product.specificationSections.length > 0) {
      return product.specificationSections.map((section, idx) => (
        <div key={idx} className="mb-6">
          <h4 className="font-medium text-lg mb-3">{section.title}</h4>
          <div className="grid grid-cols-1 gap-2">
            {section.specifications.map((spec, specIdx) => (
              <div key={specIdx} className="py-2 grid grid-cols-2 border-b border-gray-100">
                <div className="text-gray-500">{spec.name}</div>
                <div>{spec.value}</div>
              </div>
            ))}
          </div>
        </div>
      ));
    }
    
    // Otherwise, use the old specifications format
    if (product.specifications && product.specifications.length > 0) {
      return (
        <div className="grid grid-cols-1 gap-2">
          {product.specifications.map((spec, idx) => (
            <div key={idx} className="py-2 grid grid-cols-2 border-b border-gray-100">
              <div className="text-gray-500">{spec.name}</div>
              <div>{spec.value}</div>
            </div>
          ))}
        </div>
      );
    }
    
    return <p className="text-gray-500">No specifications available for this product.</p>;
  };  // Enhanced color change handler
  const handleColorChange = (color: string) => {
    console.log(`🎨 Color selected: ${color}`);
    
    // Set the selected color first
    setSelectedColor(color);
    
    // Auto-select appropriate variant for this color if available
    if (product.variantImages) {
      if (Array.isArray(product.variantImages)) {
        // Array format: find variants available for this color
        const availableForColor = product.variantImages
          .filter(item => item.color?.toLowerCase().trim() === color.toLowerCase().trim())
          .map(item => item.variant);
        
        if (availableForColor.length > 0) {
          // If current variant doesn't exist for this color, pick the first available one
          if (!selectedVariant || !availableForColor.includes(selectedVariant)) {
            console.log(`🔄 Auto-selecting variant for color ${color}:`, availableForColor[0]);
            setSelectedVariant(availableForColor[0]);
          }
        }
      } else if (typeof product.variantImages === 'object' && product.variantImages[color]) {
        // Object format: check available variants for this color
        const availableVariants = Object.keys(product.variantImages[color]);
        if (availableVariants.length > 0) {
          // If current variant doesn't exist for this color, pick the first available one
          if (!selectedVariant || !product.variantImages[color][selectedVariant]) {
            console.log(`🔄 Auto-selecting variant for color ${color}:`, availableVariants[0]);
            setSelectedVariant(availableVariants[0]);
          }
        }
      }
    } else {
      // If no variant images structure, ensure we have a selected variant
      if (!selectedVariant) {
        if (product.variants && product.variants.length > 0) {
          console.log(`🔄 Auto-selecting first variant:`, product.variants[0]);
          setSelectedVariant(product.variants[0]);
        } else if (product.sizes && product.sizes.length > 0) {
          console.log(`🔄 Auto-selecting first size:`, product.sizes[0]);
          setSelectedVariant(product.sizes[0]);
        }
      }
    }
  };
  // Enhanced variant change handler
  const handleVariantChange = (variant: string) => {
    console.log(`⚖️ Variant selected: ${variant}`);
    // Set the variant selection immediately
    setSelectedVariant(variant);
    
    // Ensure we have a selected color
    if (!selectedColor && product.colors && product.colors.length > 0) {
      console.log(`🔄 Auto-selecting first color:`, product.colors[0]);
      setSelectedColor(product.colors[0]);
    }
  };  // Handle image thumbnail click with smart color/variant detection
  const handleImageClick = (imageIndex: number) => {
    console.log(`🖼️ Image ${imageIndex} clicked - setting selectedImage from ${selectedImage} to ${imageIndex}`);
    
    // Always set the selected image first (this is the primary function)
    setSelectedImage(imageIndex);
    
    // Check if we have multiple variants to try smart detection
    const variants = product.variants || product.sizes || [];
    const hasMultipleColors = product.colors && product.colors.length > 1;
    const hasMultipleVariants = variants.length > 1;
    
    // If we only have one color and one variant, just switch the image (no need for complex detection)
    if (!hasMultipleColors && !hasMultipleVariants) {
      console.log(`ℹ️ Single color/variant product - just switching to image ${imageIndex}, no variant sync needed`);
      return;
    }
    
    // If we have only one color but multiple variants, still try variant detection
    if (!hasMultipleColors && hasMultipleVariants) {
      console.log(`ℹ️ Single color, multiple variants - attempting variant detection for image ${imageIndex}`);
      // Try to detect variant from URL or position
      if (variants.length > 0 && imageIndex < variants.length) {
        const detectedVariant = variants[imageIndex];
        console.log(`🎯 Position-based variant detection: ${detectedVariant}`);
        setSelectedVariant(detectedVariant);
        return;
      }
    }
    
    // If we have multiple colors but only one variant, try color detection
    if (hasMultipleColors && !hasMultipleVariants) {
      console.log(`ℹ️ Multiple colors, single variant - attempting color detection for image ${imageIndex}`);
      if (product.colors && product.colors.length > 0 && imageIndex < product.colors.length) {
        const detectedColor = product.colors[imageIndex];
        console.log(`🎯 Position-based color detection: ${detectedColor}`);
        setSelectedColor(detectedColor);
        return;
      }
    }
    
    // Only try complex detection if we have multiple colors AND variants AND variantImages structure
    if (hasMultipleColors && hasMultipleVariants && product.variantImages) {
      const imageUrl = product.images[imageIndex];
      
      // Strategy 1: Check variantImages structure for exact matches
      let foundMatch = false;
      
      if (Array.isArray(product.variantImages)) {
        // Array format: find matching color and variant
        const matchingEntry = product.variantImages.find(entry => 
          entry.images && entry.images.includes(imageUrl)
        );
        
        if (matchingEntry && matchingEntry.color && matchingEntry.variant) {
          console.log(`🎯 Found match in variantImages array: ${matchingEntry.color} - ${matchingEntry.variant}`);
          if (hasMultipleColors) setSelectedColor(matchingEntry.color);
          if (hasMultipleVariants) setSelectedVariant(matchingEntry.variant);
          foundMatch = true;
        }
      } else if (typeof product.variantImages === 'object') {
        // Object format: search through color-variant combinations
        for (const color of product.colors || []) {
          if (product.variantImages[color]) {
            for (const variant of variants) {
              if (product.variantImages[color][variant] && 
                  Array.isArray(product.variantImages[color][variant]) &&
                  product.variantImages[color][variant].includes(imageUrl)) {
                console.log(`🎯 Found match in variantImages object: ${color} - ${variant}`);
                if (hasMultipleColors) setSelectedColor(color);
                if (hasMultipleVariants) setSelectedVariant(variant);
                foundMatch = true;
                break;
              }
            }
            if (foundMatch) break;
          }
        }
      }
      
      // Strategy 2: Matrix-based reverse calculation (only if we have multiple options)
      if (!foundMatch && hasMultipleColors && hasMultipleVariants) {
        const colorCount = product.colors.length;
        const variantCount = variants.length;
        
        if (colorCount > 0 && variantCount > 0) {
          const colorIndex = Math.floor(imageIndex / variantCount);
          const variantIndex = imageIndex % variantCount;
          
          if (colorIndex < colorCount && variantIndex < variantCount) {
            const detectedColor = product.colors[colorIndex];
            const detectedVariant = variants[variantIndex];
            console.log(`🧮 Matrix calculation: Image ${imageIndex} = Color ${colorIndex} (${detectedColor}) + Variant ${variantIndex} (${detectedVariant})`);
            setSelectedColor(detectedColor);
            setSelectedVariant(detectedVariant);
            foundMatch = true;
          }
        }
      }
      
      // Strategy 3: URL-based detection (only try if we haven't found a match)
      if (!foundMatch && (hasMultipleColors || hasMultipleVariants)) {
        const imageUrlLower = imageUrl.toLowerCase();
        
        // Try to detect color from URL (only if multiple colors exist)
        if (hasMultipleColors) {
          const detectedColor = product.colors.find(color => {
            const colorLower = color.toLowerCase();
            return imageUrlLower.includes(colorLower) ||
                   (colorLower === 'black' && (imageUrlLower.includes('blk') || imageUrlLower.includes('black'))) ||
                   (colorLower === 'white' && (imageUrlLower.includes('wht') || imageUrlLower.includes('white'))) ||
                   (colorLower === 'blue' && (imageUrlLower.includes('blu') || imageUrlLower.includes('blue'))) ||
                   (colorLower === 'golden' && (imageUrlLower.includes('gold') || imageUrlLower.includes('golden')));
          });
          
          if (detectedColor) {
            console.log(`🔍 URL color detection: ${detectedColor}`);
            setSelectedColor(detectedColor);
            foundMatch = true;
          }
        }
        
        // Try to detect variant from URL (only if multiple variants exist)
        if (hasMultipleVariants) {
          const detectedVariant = variants.find(variant => {
            const variantLower = variant.toLowerCase();
            return imageUrlLower.includes(variantLower) ||
                   (variantLower.includes('200') && (/200(g|gm|gram|ml)/i.test(imageUrlLower))) ||
                   (variantLower.includes('230') && (/230(g|gm|gram|ml)/i.test(imageUrlLower))) ||
                   (variantLower === 'm' && /\bm\b/i.test(imageUrlLower)) ||
                   (variantLower === 'l' && /\bl\b/i.test(imageUrlLower));
          });
          
          if (detectedVariant) {
            console.log(`🔍 URL variant detection: ${detectedVariant}`);
            setSelectedVariant(detectedVariant);
            foundMatch = true;
          }
        }
      }
      
      if (!foundMatch && (hasMultipleColors || hasMultipleVariants)) {
        console.log(`⚠️ No automatic color/variant detection for image ${imageIndex}, but image switched successfully`);
      }
    } else {
      console.log(`ℹ️ No variantImages structure or only single options - just switching image to index ${imageIndex}`);
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mx-auto py-8 px-4">
        {isLoading ? (
          // Show shimmer loading state
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:divide-x lg:divide-gray-200">
            <ProductImageShimmer />
            <ProductInfoShimmer />
          </div>
        ) : (
          // Show actual product content
          <>
            {/* Breadcrumbs */}
            {/* <div className="mb-8">
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <span className="hover:text-ntan-red"><Link to="/">Home</Link></span>
                <ChevronRight className="h-4 w-4" />
                <span className="hover:text-ntan-red"><Link to={`/category/${product.category}`}>{product.category}</Link></span>
                <ChevronRight className="h-4 w-4" />
                <span className="text-gray-700 font-medium">{product.name}</span>
              </div>
            </div> */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:divide-x lg:divide-gray-200">
              {/* Product Images - Fixed Position */}
              <div className="sticky-product-images lg:max-h-[calc(100vh-2rem)] lg:overflow-hidden order-1 lg:order-none lg:pr-6">
            {/* Enhanced Debug info - remove this in production */}
            {/* Debug Panel - Commented out for production */}
            {/* {process.env.NODE_ENV === 'development' && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs space-y-2">
              <div className="font-semibold text-yellow-800">🔧 Debug Panel</div>
              <div><strong>Selected:</strong> {selectedColor} - {selectedVariant}</div>
              <div><strong>Image:</strong> {selectedImage + 1} of {product.images.length}</div>
              <div><strong>Has variantImages:</strong> {product.variantImages ? 'Yes' : 'No'}</div>
              <div><strong>VariantImages type:</strong> {Array.isArray(product.variantImages) ? 'Array' : typeof product.variantImages}</div>
              
              {product.variantImages && (
                <div className="mt-2">
                <div className="font-semibold">VariantImages Structure:</div>
                <pre className="text-xs bg-white p-2 rounded border overflow-x-auto">
                  {JSON.stringify(product.variantImages, null, 2)}
                </pre>
                </div>
              )}
              
              <div className="mt-2">
                <div className="font-semibold">Available Options:</div>
                <div><strong>Colors:</strong> {JSON.stringify(product.colors)}</div>
                <div><strong>Variants:</strong> {JSON.stringify(product.variants || product.sizes)}</div>
              </div>
              
              <div className="mt-2">
                <div className="font-semibold">Images Array:</div>
                <div className="max-h-32 overflow-y-auto">
                {product.images.map((img, idx) => (
                  <div key={idx} className={`text-xs p-1 ${idx === selectedImage ? 'bg-yellow-200' : ''}`}>
                  <strong>{idx}:</strong> {img.length > 80 ? img.substring(0, 80) + '...' : img}
                  </div>
                ))}
                </div>
              </div>
              
              <div className="mt-2 flex gap-2 flex-wrap">
                <button 
                onClick={() => {
                  console.log("🧪 Manual test: Switching to next image");
                  setSelectedImage((prev) => (prev + 1) % product.images.length);
                }}
                className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs"
                >
                Next Image
                </button>
                <button 
                onClick={() => {
                  console.log("🧪 Manual test: Triggering image logic for current selection");
                  setSelectedColor(selectedColor + '');
                }}
                className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs"
                >
                Force Update
                </button>
                <button 
                onClick={testImageSwitching}
                className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs"
                >
                Test Matrix
                </button>
              </div>
              </div>
            )} */}              <div className="mb-4 aspect-square relative overflow-hidden rounded-xl border border-gray-200 lg:max-h-[60vh] lg:aspect-auto main-product-image">
              {product.images && product.images.length > 0 ? (
                <img
                  src={product.images[selectedImage]}
                  alt={product.name}
                  className="w-full h-full object-contain lg:max-h-[60vh]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                  <ImageIcon className="h-24 w-24 text-gray-400" />
                </div>
              )}
                {/* Image counter for debugging */}
              {product.images && product.images.length > 1 && (
                <div className="absolute top-4 left-4 bg-black/60 text-white px-2 py-1 rounded text-sm">
                  {selectedImage + 1} / {product.images.length}
                </div>
              )}
              
              {/* Debug info for single variant products */}
              {/* {process.env.NODE_ENV === 'development' && (
                <div className="absolute top-4 right-16 bg-blue-600/80 text-white px-2 py-1 rounded text-xs">
                  C:{product.colors?.length || 0} V:{(product.variants || product.sizes || []).length}
                </div>
              )} */}
              
              <button
                onClick={openImageModal}
                className="image-zoom-button"
              >
                <Maximize2 className="h-5 w-5" />
              </button>
            </div>            {/* Thumbnail Gallery - Always show for better UX */}
            <div className="grid grid-cols-5 gap-2 lg:max-h-[30vh] lg:overflow-y-auto product-detail-scroll">
              {product.images && product.images.length > 0 ? (
                product.images.map((image, idx) => (                  <button
                    key={idx}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log(`Thumbnail ${idx} clicked - immediate response`);
                      handleImageClick(idx);
                    }}
                    className={`product-thumbnail aspect-square rounded-md overflow-hidden border-2 flex-shrink-0 transition-all duration-200 hover:shadow-md cursor-pointer relative ${
                      selectedImage === idx
                        ? "selected border-ntan-red shadow-md ring-2 ring-ntan-red/20"
                        : "border-transparent hover:border-gray-300"
                    }`}
                    type="button"
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} - View ${idx + 1}`}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                    {/* Small indicator for selected image */}
                    {selectedImage === idx && (
                      <div className="absolute top-1 right-1 w-2 h-2 bg-ntan-red rounded-full"></div>
                    )}
                  </button>
                ))
              ) : (
                // Show placeholder thumbnails even when no images
                Array.from({ length: 1 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-square rounded-md border-2 border-gray-200 flex items-center justify-center bg-gray-100"
                  >
                    <ImageIcon className="h-8 w-8 text-gray-400" />
                  </div>
                ))
              )}
            </div>
          </div>          {/* Product Info - Scrollable */}
          <div className="lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pl-6 product-detail-scroll order-2 lg:order-none">
            <div className="product-info-section">
            <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
            
            {/* Ratings */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className={i < Math.round(product.rating) ? "text-yellow-400" : "text-gray-300"}>
                    ★
                  </span>
                ))}
              </div>
              <span className="text-sm text-gray-500">
                {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
              </span>
            </div>
            
            {/* Price */}
            <div className="mb-6">
              {product.originalPrice && product.originalPrice > product.price ? (
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-ntan-red">₹{product.price.toFixed(2)}</span>
                  <span className="text-gray-500 line-through">₹{product.originalPrice.toFixed(2)}</span>
                  <span className="bg-ntan-red text-white text-xs px-2 py-1 rounded">
                    {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                  </span>
                </div>
              ) : (
                <span className="text-2xl font-bold text-ntan-red">₹{product.price.toFixed(2)}</span>
              )}
              <p className="text-sm text-gray-500 mt-1">Inclusive of all taxes</p>
            </div>
            
            {/* Description Preview */}
            <div className="mb-6">
              <h3 className="font-medium mb-2">Description:</h3>
              <p className="text-gray-700 line-clamp-3">
                {product.description}
              </p>
              <button
                onClick={openDescriptionModal}
                className="text-ntan-red text-sm mt-1 hover:underline"
              >
                Read More
              </button>
            </div>
            
            {/* In Stock / Out of Stock Status */}
            <div className="mb-6">
              {product.stock > 0 ? (
                <span className="text-green-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-600 inline-block"></span>
                  In Stock
                </span>
              ) : (
                <span className="text-red-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-600 inline-block"></span>
                  Out of Stock
                </span>
              )}
            </div>            {/* Color Selection */}
            {product.colors && product.colors.length > 0 && (
              <div className="variant-selection-group">
                <h3 className="variant-label">Color:</h3>
                <div className="variant-options">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => handleColorChange(color)}
                      className={
                        selectedColor === color
                          ? "variant-button variant-button-active"
                          : "variant-button variant-button-inactive"
                      }
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {/* Size/Variant Selection */}
            {((product.variants && product.variants.length > 0) || 
              (product.sizes && product.sizes.length > 0)) && (
              <div className="variant-selection-group">
                <h3 className="variant-label">{getVariantLabel()}:</h3>
                <div className="variant-options">
                  {(product.variants || product.sizes || []).map((variant) => (
                    <button
                      key={variant}
                      onClick={() => handleVariantChange(variant)}
                      className={
                        selectedVariant === variant
                          ? "variant-button variant-button-active"
                          : "variant-button variant-button-inactive"
                      }
                    >
                      {variant}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {/* Quantity */}
            <div>
              <h3 className="variant-label">Quantity:</h3>
              <div className="quantity-selector">
                <button 
                  onClick={decrementQuantity}
                  className="quantity-button"
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="quantity-display">{quantity}</span>
                <button 
                  onClick={incrementQuantity}
                  className="quantity-button"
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
            
            {/* Action Buttons */}            <div className="mt-8 flex flex-wrap gap-4">
              <Button
                className="bg-ntan-red hover:bg-ntan-red/90 px-6"
                onClick={handleAddToCart}
                disabled={product.stock <= 0}
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                Add to Cart
              </Button>
              
              <Button
                variant="outline"
                className="border-ntan-red text-ntan-red hover:bg-ntan-red/5"
                onClick={handleBuyNow}
                disabled={product.stock <= 0}
              >
                Buy Now
              </Button>
              
              <WishlistButton 
                product={{
                  id: product.id,
                  name: product.name,
                  price: product.price,
                  image: product.images[selectedImage] || ""
                }} 
                iconOnly={false}
              />
              
              <Button variant="ghost" className="px-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" className="p-0 h-5 w-5">
                      <Share className="h-5 w-5" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Share Product</DialogTitle>
                    </DialogHeader>
                    <div className="flex flex-col space-y-4 py-4">
                      <div className="flex items-center space-x-2">
                        <input 
                          className="flex-1 px-3 py-2 border rounded-md" 
                          value={window.location.href} 
                          readOnly
                        />
                        <Button 
                          onClick={() => {
                            navigator.clipboard.writeText(window.location.href);
                            toast.success("Link copied to clipboard!");
                          }}
                          size="sm"
                        >
                          Copy
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </Button>
            </div>
            
            {/* Shipping & Returns */}
            <div className="mt-8 space-y-3">
              <div className="flex items-start gap-3">
                <Truck className="w-5 h-5 mt-0.5 text-gray-600 flex-shrink-0" />
                <div>
                  <h4 className="font-medium">Free Shipping</h4>
                  <p className="text-sm text-gray-600">On all orders above ₹499</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 mt-0.5 text-gray-600 flex-shrink-0" />
                <div>
                  <h4 className="font-medium">Secure Payments</h4>
                  <p className="text-sm text-gray-600">SSL / Secure checkout</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <RotateCcw className="w-5 h-5 mt-0.5 text-gray-600 flex-shrink-0" />
                <div>
                  <h4 className="font-medium">Easy Returns</h4>
                  <p className="text-sm text-gray-600">30 days return policy</p>
                </div>
              </div>            </div>
            
            {/* Product Specifications */}
            <div className="mt-16">
              <h2 className="text-2xl font-bold mb-6">Specifications</h2>
              {renderSpecifications()}
            </div>
            
            {/* Product Reviews */}
            <div className="mt-16">
              <ProductDetailReviews />
            </div>            </div>
          </div>
            </div>
          </>
        )}
      </div>
      
      {/* Image Modal for fullscreen viewing */}
      <ImageModal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        images={product.images}
        currentIndex={selectedImage}
      />
      
      {/* Description Modal */}
      <DescriptionPreviewModal
        isOpen={isDescriptionModalOpen}
        onClose={() => setIsDescriptionModalOpen(false)}
        description={product.description}
      />
      
      <Footer />
    </>
  );
};

export default ProductDetail;
const ProductDetailSkeleton = () => {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:divide-x lg:divide-gray-200">
        {/* Product Images Skeleton - Fixed Position */}
        <div className="sticky-product-images lg:max-h-[calc(100vh-2rem)] lg:overflow-hidden order-1 lg:order-none lg:pr-6">
          {/* Main Image Skeleton */}
          <div className="mb-4 aspect-square relative overflow-hidden rounded-xl border border-gray-200 lg:max-h-[60vh] lg:aspect-auto">
            <div className="w-full h-full shimmer-skeleton lg:max-h-[60vh]"></div>
            {/* Zoom button skeleton */}
            <div className="absolute bottom-4 right-4 w-10 h-10 shimmer-circle"></div>
          </div>

          {/* Thumbnail Gallery Skeleton */}
          <div className="grid grid-cols-5 gap-2 lg:max-h-[30vh] lg:overflow-y-auto product-detail-scroll">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-square rounded-md overflow-hidden border-2 border-transparent flex-shrink-0"
              >
                <div className="w-full h-full shimmer-skeleton"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Product Info Skeleton - Scrollable */}
        <div className="lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pl-6 product-detail-scroll order-2 lg:order-none">
          <div className="product-info-section">
            {/* Title Skeleton */}
            <div className="h-8 w-3/4 shimmer-skeleton mb-2"></div>
            
            {/* Ratings Skeleton */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="w-4 h-4 shimmer-skeleton"></div>
                ))}
              </div>
              <div className="h-4 w-20 shimmer-skeleton"></div>
            </div>
            
            {/* Price Skeleton */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <div className="h-8 w-24 shimmer-skeleton"></div>
                <div className="h-6 w-20 shimmer-skeleton"></div>
                <div className="h-6 w-16 shimmer-skeleton"></div>
              </div>
              <div className="h-4 w-32 shimmer-skeleton"></div>
            </div>
            
            {/* Description Skeleton */}
            <div className="mb-6">
              <div className="h-5 w-20 shimmer-skeleton mb-2"></div>
              <div className="space-y-2">
                <div className="h-4 w-full shimmer-skeleton"></div>
                <div className="h-4 w-full shimmer-skeleton"></div>
                <div className="h-4 w-3/4 shimmer-skeleton"></div>
              </div>
              <div className="h-4 w-16 shimmer-skeleton mt-1"></div>
            </div>
            
            {/* Stock Status Skeleton */}
            <div className="mb-6">
              <div className="h-5 w-16 shimmer-skeleton"></div>
            </div>

            {/* Color Selection Skeleton */}
            <div className="variant-selection-group">
              <div className="h-5 w-12 shimmer-skeleton mb-2"></div>
              <div className="variant-options">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="h-8 w-16 shimmer-button"></div>
                ))}
              </div>
            </div>
            
            {/* Size/Variant Selection Skeleton */}
            <div className="variant-selection-group">
              <div className="h-5 w-16 shimmer-skeleton mb-2"></div>
              <div className="variant-options">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-8 w-12 shimmer-button"></div>
                ))}
              </div>
            </div>
            
            {/* Quantity Skeleton */}
            <div className="mb-6">
              <div className="h-5 w-16 shimmer-skeleton mb-2"></div>
              <div className="flex items-center">
                <div className="h-10 w-10 shimmer-skeleton rounded-md mr-2"></div>
                <div className="h-10 w-12 shimmer-skeleton mr-2"></div>
                <div className="h-10 w-10 shimmer-skeleton rounded-md"></div>
              </div>
            </div>
            
            {/* Action Buttons Skeleton */}
            <div className="mt-8 flex flex-wrap gap-4">
              <div className="h-10 w-32 shimmer-button"></div>
              <div className="h-10 w-24 shimmer-button"></div>
              <div className="h-10 w-10 shimmer-circle"></div>
              <div className="h-10 w-10 shimmer-circle"></div>
            </div>
            
            {/* Shipping & Returns Skeleton */}
            <div className="mt-8 space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-5 h-5 mt-0.5 shimmer-skeleton flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="h-5 w-24 shimmer-skeleton mb-1"></div>
                    <div className="h-4 w-40 shimmer-skeleton"></div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Product Specifications Skeleton */}
            <div className="mt-16">
              <div className="h-7 w-32 shimmer-skeleton mb-6"></div>
              <div className="space-y-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="py-2 grid grid-cols-2 border-b border-gray-100">
                    <div className="h-4 w-20 shimmer-skeleton"></div>
                    <div className="h-4 w-32 shimmer-skeleton"></div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Product Reviews Skeleton */}
            <div className="mt-16">
              <div className="h-7 w-24 shimmer-skeleton mb-6"></div>
              <div className="space-y-6">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="border-b border-gray-200 pb-6">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 shimmer-circle"></div>
                      <div className="flex-1">
                        <div className="h-4 w-24 shimmer-skeleton mb-1"></div>
                        <div className="h-3 w-16 shimmer-skeleton"></div>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className="w-4 h-4 shimmer-skeleton"></div>
                        ))}
                      </div>
                    </div>
                    <div className="h-5 w-40 shimmer-skeleton mb-2"></div>
                    <div className="space-y-2">
                      <div className="h-4 w-full shimmer-skeleton"></div>
                      <div className="h-4 w-5/6 shimmer-skeleton"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
