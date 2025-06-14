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
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E",
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Cpath d='M160 140h80v120h-80z' fill='%23e5e7eb'/%3E%3Cpath d='M180 180h40v40h-40z' fill='%23d1d5db'/%3E%3C/svg%3E"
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
    }
  };
  
  // Update calls to loadReviewsCount with the new function
  useEffect(() => {
    if (!id) {
      console.log("ProductDetail - No product ID provided, using mock data");
      setProduct(productData);
      return;
    }
    
    const fetchProductFromAPI = async () => {
      try {
        console.log("ProductDetail - Fetching product with ID:", id);
        
        // Fetch the product from the API
        const response = await fetch(`/api/products/${id}`);
        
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
            const initialSelectedImage = 
              foundProduct.defaultImageIndex !== undefined && 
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
    };
    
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
  }, [product, selectedColor, selectedVariant]);// Update product image when color or variant changes
  useEffect(() => {
    // Skip updates if product isn't fully loaded yet
    if (!product || !product.images || product.images.length === 0) {
      return;
    }
    
    // Skip if we don't have a selected color and variant
    if (!selectedColor || !selectedVariant) {
      return;
    }
    
    // Debug logs for troubleshooting
    console.log("Image switching triggered:", { selectedColor, selectedVariant });
    console.log("Product images array length:", product.images.length);
    console.log("Product variant images structure:", product.variantImages);
    
    // ENHANCED STRATEGY 1: Use the variantImages structure if available
    if (product.variantImages && Object.keys(product.variantImages).length > 0) {
      console.log("Using variantImages structure for image matching");
      
      // First try exact color + variant match
      if (
        product.variantImages[selectedColor] && 
        product.variantImages[selectedColor][selectedVariant] &&
        product.variantImages[selectedColor][selectedVariant].length > 0
      ) {
        const variantImages = product.variantImages[selectedColor][selectedVariant];
        const variantImageUrl = variantImages[0];
        console.log("Found exact variant image URL:", variantImageUrl);
        
        const imageIndex = product.images.findIndex(img => img === variantImageUrl);
        if (imageIndex >= 0) {
          console.log("✅ SUCCESS: Setting image to index", imageIndex);
          setSelectedImage(imageIndex);
          return;
        }
      }
      
      // STRATEGY 2: Case-insensitive matching
      const normalizedSelectedColor = selectedColor.toLowerCase().trim();
      const normalizedSelectedVariant = selectedVariant.toLowerCase().trim();
      
      const colorKeys = Object.keys(product.variantImages);
      const matchingColorKey = colorKeys.find(colorKey => 
        colorKey.toLowerCase().trim() === normalizedSelectedColor
      );
      
      if (matchingColorKey) {
        const colorVariants = product.variantImages[matchingColorKey];
        const variantKeys = Object.keys(colorVariants);
        const matchingVariantKey = variantKeys.find(variantKey => 
          variantKey.toLowerCase().trim() === normalizedSelectedVariant
        );
        
        if (matchingVariantKey && colorVariants[matchingVariantKey].length > 0) {
          const matchedImageUrl = colorVariants[matchingVariantKey][0];
          const matchedImageIndex = product.images.findIndex(img => img === matchedImageUrl);
          
          if (matchedImageIndex >= 0) {
            console.log("✅ SUCCESS: Case-insensitive match at index", matchedImageIndex);
            setSelectedImage(matchedImageIndex);
            return;
          }
        }
        
        // Fallback: use first variant for this color
        const anyVariant = variantKeys[0];
        if (anyVariant && colorVariants[anyVariant] && colorVariants[anyVariant].length > 0) {
          const colorImageUrl = colorVariants[anyVariant][0];
          const colorImageIndex = product.images.findIndex(img => img === colorImageUrl);
          
          if (colorImageIndex >= 0) {
            console.log("✅ SUCCESS: Color fallback at index", colorImageIndex);
            setSelectedImage(colorImageIndex);
            return;
          }
        }
      }
    }
    
    // STRATEGY 3: URL-based color matching (enhanced)
    const normalizedColor = selectedColor.toLowerCase().trim();
    const colorBasedIndex = product.images.findIndex(img => {
      const imgLower = img.toLowerCase();
      return imgLower.includes(normalizedColor) || 
             (normalizedColor === 'black' && (imgLower.includes('blk') || imgLower.includes('black'))) ||
             (normalizedColor === 'white' && (imgLower.includes('wht') || imgLower.includes('white'))) ||
             (normalizedColor === 'blue' && (imgLower.includes('blu') || imgLower.includes('blue'))) ||
             (normalizedColor === 'red' && imgLower.includes('red')) ||
             (normalizedColor === 'green' && imgLower.includes('green')) ||
             (normalizedColor === 'olive' && imgLower.includes('olive'));
    });
    
    if (colorBasedIndex >= 0) {
      console.log("✅ SUCCESS: Color URL match at index", colorBasedIndex);
      setSelectedImage(colorBasedIndex);
      return;
    }
    
    // STRATEGY 4: Enhanced variant/weight matching in URL
    const normalizedVariant = selectedVariant.toLowerCase().trim();
    const variantBasedIndex = product.images.findIndex(img => {
      const imgLower = img.toLowerCase();
      return imgLower.includes(normalizedVariant) || 
             // Weight patterns: 200g, 200gm, 200gram, 240ml, etc.
             (normalizedVariant === '200' && (/200(g|gm|gram|ml|mm|cm|kg)/i.test(imgLower))) ||
             (normalizedVariant === '240' && (/240(g|gm|gram|ml|mm|cm|kg)/i.test(imgLower))) ||
             // Size patterns: M, L, XL, etc.
             (normalizedVariant === 'm' && (/[^a-z]m[^a-z]/i.test(imgLower))) ||
             (normalizedVariant === 'l' && (/[^a-z]l[^a-z]/i.test(imgLower))) ||
             (normalizedVariant === 'xl' && imgLower.includes('xl')) ||
             // Inches patterns: 24", 24-inch, etc.
             (normalizedVariant.match(/^\d+$/) && 
              (imgLower.includes(normalizedVariant + '"') || 
               imgLower.includes(normalizedVariant + 'in') || 
               imgLower.includes(normalizedVariant + '-inch')));
    });
    
    if (variantBasedIndex >= 0) {
      console.log("✅ SUCCESS: Variant URL match at index", variantBasedIndex);
      setSelectedImage(variantBasedIndex);
      return;
    }
    
    // STRATEGY 5: Combined color + variant in URL
    if (selectedColor && selectedVariant) {
      const combinedIndex = product.images.findIndex(img => {
        const imgLower = img.toLowerCase();
        const hasColor = imgLower.includes(normalizedColor) || 
                        (normalizedColor === 'black' && imgLower.includes('blk')) ||
                        (normalizedColor === 'white' && imgLower.includes('wht'));
        const hasVariant = imgLower.includes(normalizedVariant) || 
                          (normalizedVariant.match(/^\d+$/) && imgLower.includes(normalizedVariant));
        return hasColor && hasVariant;
      });
      
      if (combinedIndex >= 0) {
        console.log("✅ SUCCESS: Combined color+variant match at index", combinedIndex);
        setSelectedImage(combinedIndex);
        return;
      }
    }
    
    // STRATEGY 6: Position-based matching
    const colorIndex = product.colors.findIndex(c => 
      c.toLowerCase() === selectedColor.toLowerCase()
    );
    
    if (colorIndex >= 0 && colorIndex < product.images.length) {
      console.log("✅ SUCCESS: Position-based match at index", colorIndex);
      setSelectedImage(colorIndex);
      return;
    }
    
    // STRATEGY 7: Always provide visual feedback
    if (product.images.length > 1) {
      console.log("🔄 FALLBACK: Cycling through images for visual feedback");
      const currentIndex = selectedImage;
      const newIndex = (currentIndex + 1) % product.images.length;
      setSelectedImage(newIndex);
    }
    
  }, [selectedColor, selectedVariant, product.images, product.variantImages]); // Removed selectedImage from deps to prevent infinite loop
  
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
  };

  return (
    <>
      <Navbar />
      
      <div className="container mx-auto py-8 px-4">
        {/* Breadcrumbs */}
        <div className="mb-8">
          <div className="flex items-center gap-1 text-sm text-gray-500">
            <span className="hover:text-ntan-red"><Link to="/">Home</Link></span>
            <ChevronRight className="h-4 w-4" />
            <span className="hover:text-ntan-red"><Link to={`/category/${product.category}`}>{product.category}</Link></span>
            <ChevronRight className="h-4 w-4" />
            <span className="text-gray-700 font-medium">{product.name}</span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">          {/* Product Images */}
          <div>
            {/* Debug info - remove this in production */}
            {process.env.NODE_ENV === 'development' && (
              <div className="mb-2 p-2 bg-gray-100 rounded text-xs">
                <div>Selected: {selectedColor} - {selectedVariant}</div>
                <div>Image {selectedImage + 1} of {product.images.length}</div>
                <div>Has variantImages: {product.variantImages ? 'Yes' : 'No'}</div>
              </div>
            )}
            
            <div className="mb-4 aspect-square relative overflow-hidden rounded-xl border border-gray-200">
              {product.images && product.images.length > 0 ? (
                <img
                  src={product.images[selectedImage]}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                  <ImageIcon className="h-24 w-24 text-gray-400" />
                </div>
              )}
              <button
                onClick={openImageModal}
                className="absolute bottom-4 right-4 bg-white/80 hover:bg-white p-2 rounded-full text-gray-800 shadow-sm"
              >
                <Maximize2 className="h-5 w-5" />
              </button>
            </div>
            
            {/* Thumbnail Gallery */}
            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {product.images.map((image, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`aspect-square rounded-md overflow-hidden border-2 ${
                      selectedImage === idx
                        ? "border-ntan-red"
                        : "border-transparent hover:border-gray-300"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} - View ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Product Info */}
          <div>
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
            </div>
              {/* Color Selection */}
            {product.colors && product.colors.length > 0 && (              <div className="mb-6">
                <h3 className="font-medium mb-2">Color:</h3>
                <div className="flex flex-wrap gap-2">                  {product.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        console.log(`🎨 Color selected: ${color}`);
                        
                        // Set the selected color first
                        setSelectedColor(color);
                        
                        // Auto-select appropriate variant for this color if available
                        if (product.variantImages && product.variantImages[color]) {
                          const availableVariants = Object.keys(product.variantImages[color]);
                          if (availableVariants.length > 0) {
                            // If current variant doesn't exist for this color, pick the first available one
                            if (!selectedVariant || !product.variantImages[color][selectedVariant]) {
                              console.log(`🔄 Auto-selecting variant for color ${color}:`, availableVariants[0]);
                              setSelectedVariant(availableVariants[0]);
                            }
                          }
                        } else {
                          // If no variant images structure, ensure we have a selected variant
                          if (!selectedVariant && product.variants && product.variants.length > 0) {
                            setSelectedVariant(product.variants[0]);
                          } else if (!selectedVariant && product.sizes && product.sizes.length > 0) {
                            setSelectedVariant(product.sizes[0]);
                          }
                        }
                      }}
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
              (product.sizes && product.sizes.length > 0)) && (              <div className="mb-6">
                <h3 className="font-medium mb-2">{getVariantLabel()}:</h3>
                <div className="flex flex-wrap gap-2">                  {(product.variants || product.sizes || []).map((variant) => (
                    <button
                      key={variant}
                      onClick={() => {
                        console.log(`⚖️ Variant selected: ${variant}`);
                        // Set the variant selection immediately
                        setSelectedVariant(variant);
                      }}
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
              <h3 className="font-medium mb-2">Quantity:</h3>
              <div className="flex items-center border border-gray-300 rounded-full w-fit">                <button 
                  onClick={decrementQuantity}
                  className="px-3 py-2 text-gray-600 hover:text-ntan-red disabled:opacity-50"
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-4 font-medium">{quantity}</span>                <button 
                  onClick={incrementQuantity}
                  className="px-3 py-2 text-gray-600 hover:text-ntan-red disabled:opacity-50"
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
              </div>
            </div>
          </div>
        </div>
        
        {/* Product Specifications */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Specifications</h2>
          {renderSpecifications()}
        </div>
        
        {/* Product Reviews */}
        <ProductDetailReviews />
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
