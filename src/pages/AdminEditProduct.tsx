import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useCategories } from "@/contexts/CategoryContext";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PackagePlus, X, CheckCircle2, Image as ImageIcon, Plus, Trash } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";

// Define a product image type
interface ProductImage {
  url: string;
  isDefault: boolean;
  colorId?: string;
  variantId?: string;
}

// Define specification type for product details
interface ProductSpecification {
  name: string;
  value: string;
}

// Define specification section type
interface SpecificationSection {
  title: string;
  specifications: ProductSpecification[];
}

// Define the variant type
type VariantType = "size" | "weight" | "screenSize" | "sizeInches";

// Define the schema for the form
const productSchema = z.object({
  name: z.string().min(3, { message: "Product name must be at least 3 characters" }),
  price: z.coerce.number().positive({ message: "Price must be a positive number" }),
  originalPrice: z.coerce.number().positive({ message: "Original price must be a positive number" }).optional(),
  categoryId: z.string({ message: "Please select a category" }),
  description: z.string().optional(),
  isSale: z.boolean().default(false),
  isNew: z.boolean().default(false),
  rating: z.coerce.number().min(1).max(5).default(5),
  colors: z.array(z.string()).min(1, { message: "At least one color is required" }),
  variantType: z.enum(["size", "weight", "screenSize", "sizeInches"]),
  variants: z.array(z.string()).min(1, { message: "At least one variant option is required" }),
  stock: z.coerce.number().int().min(0, { message: "Stock must be a non-negative number" }).default(0),
  specificationSections: z.array(z.object({
    title: z.string().min(1, { message: "Section title is required" }),
    specifications: z.array(z.object({
      name: z.string().min(1, { message: "Specification name is required" }),
      value: z.string().min(1, { message: "Specification value is required" })
    }))
  })).default([]),
});

type ProductFormValues = z.infer<typeof productSchema>;

const AdminEditProduct = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { categories, refreshCategories } = useCategories();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  
  // New state variables for colors and variants
  const [newColor, setNewColor] = useState("");
  const [variantOptions, setVariantOptions] = useState<string[]>([]);
  const [newVariantOption, setNewVariantOption] = useState("");
  const [currentColorVariant, setCurrentColorVariant] = useState<{colorId: string, variantId: string} | null>(null);
  const [productLoaded, setProductLoaded] = useState(false);
  
  // New state variables for specifications
  const [newSpecName, setNewSpecName] = useState("");
  const [newSpecValue, setNewSpecValue] = useState("");
  const [newSectionTitle, setNewSectionTitle] = useState("");
  
  // Error message state
  const [errorMessage, setErrorMessage] = useState("");
  const [errorTitle, setErrorTitle] = useState("Error");

  // Form instance
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      categoryId: "",
      description: "",
      isSale: false,
      isNew: true,
      rating: 5,
      colors: [],
      variantType: "size",
      variants: [],
      stock: 10,
      specificationSections: [],
    },
  });
  
  // Helper to find category ID by name
  const getCategoryIdByName = (categoryName: string): string => {
    const category = categories.find(c => c.name === categoryName);
    return category ? category.id : "";
  };

  // Refresh categories when component mounts, but don't do this on every render
  useEffect(() => {
    // Only refresh categories once when component mounts
    const loadCategories = async () => {
      console.log("AdminEditProduct: Refreshing categories from server");
      await refreshCategories();
    };
    
    loadCategories();
    // Empty dependency array ensures this only runs once on mount
  }, []);
  
  // Check if user is admin
  useEffect(() => {
    // Get user data from localStorage
    const userInfoStr = localStorage.getItem("userInfo");
    let isAdmin = false;
    let isCompany = false;
    
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        isAdmin = userInfo.isAdmin === true;
        isCompany = userInfo.isCompany === true;
      } catch (err) {
        console.error("Error parsing user info:", err);
      }
    }
    
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    
    // Allow access to users who are either:
    // 1. Company Owner (isAdmin=true AND isCompany=true)
    // 2. Regular Admin (isCompany=true)
    const hasAdminAccess = isCompany;
    
    if (!isLoggedIn || !hasAdminAccess) {
      setErrorTitle("Access Denied");
      setErrorMessage("You must be logged in as an admin to access this page.");
      navigate("/login");
    }
  }, [navigate]);
  
  // Load product data when component mounts or ID changes
  useEffect(() => {
    const loadProduct = async () => {
      if (!id) {
        setErrorTitle("Product Not Found");
        setErrorMessage("No product ID provided.");
        return;
      }
      
      try {
        // Fetch product from API instead of localStorage
        const response = await fetch(`/api/products/${id}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch product: ${response.statusText}`);
        }
        
        const product = await response.json();
        
        if (!product) {
          setErrorTitle("Product Not Found");
          setErrorMessage(`Product with ID ${id} was not found.`);
          return;
        }
        
        // Initialize form with product data
        form.reset({
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          categoryId: product.categoryId || getCategoryIdByName(product.category),
          description: product.description || "",
          isSale: product.isSale || false,
          isNew: product.isNew || false,
          rating: product.rating || 5,
          colors: product.colors || [],
          variantType: product.variantType || "size",
          variants: product.variants || [],
          stock: product.stock || 0,
          specificationSections: product.specificationSections || [],
        });
        
        // Setup product images
        const productImageArray: ProductImage[] = [];
        
        if (product.images && Array.isArray(product.images)) {
          // Process image data
          // First try to load the color-variant organized images
          if (product.variantImages && Object.keys(product.variantImages).length > 0) {
            // We have color and variant specific images
            Object.keys(product.variantImages).forEach(color => {
              Object.keys(product.variantImages[color]).forEach(variant => {
                const images = product.variantImages[color][variant];
                if (images && Array.isArray(images)) {
                  images.forEach(img => {
                    productImageArray.push({
                      url: img,
                      isDefault: img === product.image,
                      colorId: color,
                      variantId: variant
                    });
                  });
                }
              });
            });
          } else {
            // Fallback to simple image list
            product.images.forEach((img: string, index: number) => {
              const isDefault = index === product.defaultImageIndex || img === product.image;
              productImageArray.push({
                url: img,
                isDefault,
                colorId: product.colors && product.colors.length > 0 ? product.colors[0] : "",
                variantId: product.variants && product.variants.length > 0 ? product.variants[0] : ""
              });
            });
          }
        } else if (product.image) {
          // If there's only a single image
          productImageArray.push({
            url: product.image,
            isDefault: true,
            colorId: product.colors && product.colors.length > 0 ? product.colors[0] : "",
            variantId: product.variants && product.variants.length > 0 ? product.variants[0] : ""
          });
        }
        
        setProductImages(productImageArray);
        setProductLoaded(true);
      } catch (err) {
        console.error("Error loading product:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load product details. Please try again.",
        });
      }
    };
    
    if (categories.length > 0) {
      loadProduct();
    }
  }, [id, form, categories, getCategoryIdByName]);

  // Add a color to the product
  const handleAddColor = () => {
    if (!newColor.trim()) {
      setErrorMessage("Please enter a color name");
      return;
    }

    const currentColors = form.getValues("colors");
    if (currentColors.includes(newColor.trim())) {
      setErrorMessage("This color already exists");
      return;
    }

    form.setValue("colors", [...currentColors, newColor.trim()]);
    setNewColor("");
  };

  // Remove a color
  const handleRemoveColor = (colorToRemove: string) => {
    const currentColors = form.getValues("colors");
    form.setValue("colors", currentColors.filter(color => color !== colorToRemove));
    
    // Remove images associated with this color
    setProductImages(productImages.filter(img => img.colorId !== colorToRemove));
  };

  // Add a variant option
  const handleAddVariantOption = () => {
    if (!newVariantOption.trim()) {
      setErrorMessage("Please enter a variant option");
      return;
    }

    const currentVariants = form.getValues("variants");
    if (currentVariants.includes(newVariantOption.trim())) {
      setErrorMessage("This variant option already exists");
      return;
    }

    form.setValue("variants", [...currentVariants, newVariantOption.trim()]);
    setNewVariantOption("");
  };

  // Remove a variant option
  const handleRemoveVariantOption = (variantToRemove: string) => {
    const currentVariants = form.getValues("variants");
    form.setValue("variants", currentVariants.filter(variant => variant !== variantToRemove));
    
    // Remove images associated with this variant
    setProductImages(productImages.filter(img => img.variantId !== variantToRemove));
  };

  // Set the current color-variant combination for image upload
  const setImageUploadTarget = (colorId: string, variantId: string) => {
    setCurrentColorVariant({ colorId, variantId });
  };

  // Handle adding a new image
  const handleAddImage = () => {
    // Basic URL validation
    if (!newImageUrl.trim()) {
      setErrorMessage("Please enter an image URL");
      return;
    }
    
    if (!newImageUrl.match(/^https?:\/\/.+\..+/i)) {
      setErrorMessage("Please enter a valid image URL");
      return;
    }
    
    if (productImages.length >= 32) {
      setErrorMessage("Maximum number of images reached (32)");
      return;
    }
    
    // Check if we have a color-variant selection
    if (!currentColorVariant) {
      setErrorMessage("Please select a color and variant first");
      return;
    }
    
    // If this is the first image for this color-variant, make it default for this combo
    const isDefault = !productImages.some(img => 
      img.colorId === currentColorVariant.colorId && 
      img.variantId === currentColorVariant.variantId
    );
    
    setProductImages([...productImages, { 
      url: newImageUrl, 
      isDefault,
      colorId: currentColorVariant.colorId,
      variantId: currentColorVariant.variantId
    }]);
    setNewImageUrl("");
  };

  // Handle removing an image
  const handleRemoveImage = (index: number) => {
    const newImages = [...productImages];
    const removedImage = newImages.splice(index, 1)[0];
    
    // If we removed the default image, make the first remaining image the default
    if (removedImage.isDefault) {
      const sameComboImages = newImages.filter(
        img => img.colorId === removedImage.colorId && img.variantId === removedImage.variantId
      );
      if (sameComboImages.length > 0) {
        sameComboImages[0].isDefault = true;
      }
    }
    
    setProductImages(newImages);
  };

  // Handle setting an image as default
  const handleSetDefaultImage = (index: number) => {
    const imageToSetDefault = productImages[index];
    if (!imageToSetDefault) return;
    
    const newImages = productImages.map((img) => ({
      ...img,
      isDefault: img.colorId === imageToSetDefault.colorId && 
                img.variantId === imageToSetDefault.variantId
        ? img === imageToSetDefault
        : img.isDefault
    }));
    
    setProductImages(newImages);
  };

  // Add new function for handling specification sections
  const handleAddSpecificationSection = () => {
    if (!newSectionTitle.trim()) {
      setErrorMessage("Please enter a section title");
      return;
    }

    const currentSections = form.getValues("specificationSections") || [];
    
    // Check if this section title already exists
    if (currentSections.some(section => section.title.toLowerCase() === newSectionTitle.trim().toLowerCase())) {
      setErrorMessage(`A section with title "${newSectionTitle}" already exists.`);
      return;
    }

    // Add the new section
    const updatedSections = [
      ...currentSections,
      { 
        title: newSectionTitle.trim(), 
        specifications: [] 
      }
    ];
    
    form.setValue("specificationSections", updatedSections, { shouldValidate: true });
    setNewSectionTitle("");
  };

  // Add specification to a section
  const handleAddSpecification = (sectionIndex: number) => {
    if (!newSpecName.trim() || !newSpecValue.trim()) {
      setErrorMessage("Both specification name and value are required.");
      return;
    }

    const currentSections = form.getValues("specificationSections") || [];
    const currentSection = currentSections[sectionIndex];
    
    // Check if this specification name already exists in the section
    if (currentSection.specifications.some(spec => spec.name.toLowerCase() === newSpecName.trim().toLowerCase())) {
      setErrorMessage(`A specification with name "${newSpecName}" already exists in this section.`);
      return;
    }

    // Add the new specification to the section
    const updatedSections = [...currentSections];
    updatedSections[sectionIndex].specifications.push({
      name: newSpecName.trim(),
      value: newSpecValue.trim()
    });
    
    form.setValue("specificationSections", updatedSections, { shouldValidate: true });
    
    // Clear inputs
    setNewSpecName("");
    setNewSpecValue("");
  };

  // Remove a specification from a section
  const handleRemoveSpecification = (sectionIndex: number, specIndex: number) => {
    const currentSections = form.getValues("specificationSections") || [];
    const updatedSections = [...currentSections];
    updatedSections[sectionIndex].specifications.splice(specIndex, 1);
    form.setValue("specificationSections", updatedSections, { shouldValidate: true });
  };

  // Remove an entire section
  const handleRemoveSection = (sectionIndex: number) => {
    const currentSections = form.getValues("specificationSections") || [];
    const updatedSections = currentSections.filter((_, i) => i !== sectionIndex);
    form.setValue("specificationSections", updatedSections, { shouldValidate: true });
  };

  // Submit form handler
  const onSubmit = (data: ProductFormValues) => {
    // Validate that at least one image is provided
    if (productImages.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "At least one product image is required"
      });
      return;
    }
    
    // Check that each color-variant combination has at least one image
    const colorVariantCombos = [];
    for (const color of data.colors) {
      for (const variant of data.variants) {
        colorVariantCombos.push({ color, variant });
      }
    }
    
    const missingImageCombos = colorVariantCombos.filter(combo => 
      !productImages.some(img => img.colorId === combo.color && img.variantId === combo.variant)
    );
    
    if (missingImageCombos.length > 0) {
      const missingCombo = missingImageCombos[0];
      toast({
        variant: "destructive",
        title: "Error",
        description: `Missing image for ${missingCombo.color} - ${missingCombo.variant}`
      });
      return;
    }
    
    // Refresh categories to ensure we have the most up-to-date list
    refreshCategories().then(() => {
      setIsSubmitting(true);
      
      try {
        // Get existing products from localStorage
        const productsString = localStorage.getItem("productsData");
        const allProducts = productsString ? JSON.parse(productsString) : [];
        
        // Find the product to update
        const productIndex = allProducts.findIndex((p: any) => p.id.toString() === id?.toString());
        
        if (productIndex === -1) {
          throw new Error("Product not found.");
        }
        
        // Find the category name from the selected category ID
        const selectedCategory = categories.find(cat => cat.id === data.categoryId);
        const categoryName = selectedCategory ? selectedCategory.name : data.categoryId;
        
        // Group images by color and variant
        const groupedImages: Record<string, Record<string, string[]>> = {};
        data.colors.forEach(color => {
          groupedImages[color] = {};
          data.variants.forEach(variant => {
            const images = productImages
              .filter(img => img.colorId === color && img.variantId === variant)
              .map(img => img.url);
            groupedImages[color][variant] = images;
          });
        });
        
        // Find a default image
        const defaultImage = productImages.find(img => img.isDefault)?.url || productImages[0].url;
        
        // Create the updated product object
        const updatedProduct = {
          ...allProducts[productIndex],
          id: id,
          name: data.name,
          price: data.price,
          ...(data.originalPrice && { originalPrice: data.originalPrice }),
          image: defaultImage, // Main image (for backward compatibility)
          images: productImages.map(img => img.url), // All product images
          defaultImageIndex: productImages.findIndex(img => img.isDefault), // Index of default image
          category: categoryName, // Use category name instead of ID for consistency
          categoryId: data.categoryId, // Store original category ID for editing
          description: data.description || "",
          isSale: data.isSale,
          isNew: data.isNew,
          rating: data.rating,
          inStock: true, // Add inStock property for proper filtering
          stock: data.stock,
          // New properties
          colors: data.colors,
          variantType: data.variantType,
          variants: data.variants,
          variantImages: groupedImages,
          // Remove old specifications
          specifications: undefined, 
          // Add new specification sections
          specificationSections: data.specificationSections || [],
        };
        
        // Update the product in the array
        allProducts[productIndex] = updatedProduct;
        
        // Save all products back to localStorage
        localStorage.setItem("productsData", JSON.stringify(allProducts));
        
        // Update products by category
        const productsByCategoryString = localStorage.getItem("products");
        let productsByCategory = {};
        
        try {
          if (productsByCategoryString) {
            productsByCategory = JSON.parse(productsByCategoryString);
          }
        } catch (error) {
          console.error("Error parsing products by category from localStorage:", error);
        }
        
        // Ensure the category exists in the products by category object
        if (!productsByCategory[categoryName]) {
          productsByCategory[categoryName] = [];
        }
        
        // Find if product already exists in this category
        const productInCategoryIndex = productsByCategory[categoryName].findIndex(
          (p: any) => p.id.toString() === id?.toString()
        );
        
        if (productInCategoryIndex >= 0) {
          // Update product
          productsByCategory[categoryName][productInCategoryIndex] = updatedProduct;
        } else {
          // Add product to category
          productsByCategory[categoryName].push(updatedProduct);
        }
        
        // Save back to localStorage
        localStorage.setItem("products", JSON.stringify(productsByCategory));
        
        toast({
          title: "Success!",
          description: `${data.name} has been updated in the ${categoryName} category.`,
        });
        
        // Navigate back to admin page
        setTimeout(() => {
          navigate("/admin");
        }, 2000);
      } catch (error) {
        console.error("Error updating product:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to update product. Please try again."
        });
      } finally {
        setIsSubmitting(false);
      }
    });
  };

  // If the product hasn't loaded yet, show a loading message
  if (!productLoaded) {
    return (
      <>
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <p>Loading product data...</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Make sure the specifications table display is safe
  const getFormSpecificationSections = () => {
    return form.getValues("specificationSections") || [];
  }

  // Check if there's an error message to display
  if (errorMessage) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
          <h2 className="text-xl font-bold text-red-600 mb-4">{errorTitle}</h2>
          <p className="mb-6">{errorMessage}</p>
          <Button 
            onClick={() => {
              setErrorMessage("");
              if (errorTitle === "Product Not Found") {
                navigate("/admin"); 
              }
            }}
          >
            {errorTitle === "Product Not Found" ? "Go Back to Admin" : "Try Again"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8 flex items-center justify-center">
            <div className="bg-joy-red/10 rounded-full p-3 mr-3">
              <PackagePlus className="h-8 w-8 text-joy-red" />
            </div>
            <h1 className="text-3xl font-bold">Edit Product</h1>
          </div>
          
          <div className="bg-white shadow-lg rounded-lg p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Product Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Name*</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter product name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category*</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category.id} value={category.id}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price* (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            placeholder="0.00" 
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="originalPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Original Price (₹) (Optional for sale items)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            placeholder="0.00" 
                            {...field}
                            value={field.value || ''}
                            onChange={(e) => field.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                {/* Colors Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Product Colors*</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="w-48"
                      placeholder="Add a color (e.g., Red)"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddColor();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      onClick={handleAddColor}
                      variant="outline"
                      size="sm"
                      className="h-10"
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add Color
                    </Button>
                  </div>
                  
                  {form.formState.errors.colors && (
                    <p className="text-sm font-medium text-destructive">
                      {form.formState.errors.colors.message}
                    </p>
                  )}
                  
                  {form.getValues("colors").length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {form.getValues("colors").map((color, index) => (
                        <div
                          key={index}
                          className="bg-gray-100 rounded-full px-3 py-1 flex items-center"
                        >
                          <span>{color}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveColor(color)}
                            className="h-6 w-6 p-0 ml-1"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Variant Type Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Variant Type*</h3>
                  <FormField
                    control={form.control}
                    name="variantType"
                    render={({ field }) => (
                      <FormItem className="space-y-2">
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            value={field.value}
                            className="flex flex-wrap gap-4"
                          >
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="size" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                Size (S, M, L, XL)
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="weight" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                Weight (100g, 250g, 500g)
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="screenSize" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                Screen Size (13", 15", 17")
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="sizeInches" />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                Size in Inches (4", 6")
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                {/* Variant Options Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Variant Options*</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="w-48"
                      placeholder={`Add a ${form.getValues("variantType") === "size" ? "size" : 
                                    form.getValues("variantType") === "weight" ? "weight" : 
                                    form.getValues("variantType") === "screenSize" ? "screen size" : 
                                    "size in inches"}`}
                      value={newVariantOption}
                      onChange={(e) => setNewVariantOption(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddVariantOption();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      onClick={handleAddVariantOption}
                      variant="outline"
                      size="sm"
                      className="h-10"
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add Option
                    </Button>
                  </div>
                  
                  {form.formState.errors.variants && (
                    <p className="text-sm font-medium text-destructive">
                      {form.formState.errors.variants.message}
                    </p>
                  )}
                  
                  {form.getValues("variants").length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {form.getValues("variants").map((variant, index) => (
                        <div
                          key={index}
                          className="bg-gray-100 rounded-full px-3 py-1 flex items-center"
                        >
                          <span>{variant}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveVariantOption(variant)}
                            className="h-6 w-6 p-0 ml-1"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Product Images Section */}
                {form.getValues("colors").length > 0 && form.getValues("variants").length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Product Images*</h3>
                    <div className="p-4 border rounded-md">
                      {/* Color-Variant Selector */}
                      <div className="mb-4">
                        <p className="text-sm font-medium mb-2">Select Color and Variant:</p>
                        <div className="grid grid-cols-1 gap-4">
                          <div className="flex flex-wrap gap-2">
                            {form.getValues("colors").map((color) => (
                              <Button
                                key={color}
                                type="button"
                                variant={currentColorVariant?.colorId === color ? "default" : "outline"}
                                size="sm"
                                onClick={() => {
                                  const firstVariant = form.getValues("variants")[0];
                                  if (firstVariant) {
                                    setImageUploadTarget(color, firstVariant);
                                  }
                                }}
                              >
                                {color}
                              </Button>
                            ))}
                          </div>
                          
                          {currentColorVariant?.colorId && (
                            <div className="flex flex-wrap gap-2">
                              {form.getValues("variants").map((variant) => (
                                <Button
                                  key={variant}
                                  type="button"
                                  variant={currentColorVariant?.variantId === variant ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => {
                                    if (currentColorVariant.colorId) {
                                      setImageUploadTarget(currentColorVariant.colorId, variant);
                                    }
                                  }}
                                >
                                  {variant}
                                </Button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {/* Image URL Input */}
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2">
                          <Input
                            className="flex-1"
                            placeholder="Enter image URL"
                            value={newImageUrl}
                            onChange={(e) => {
                              setNewImageUrl(e.target.value);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddImage();
                              }
                            }}
                          />
                          <Button
                            type="button"
                            onClick={handleAddImage}
                            disabled={productImages.length >= 32}
                            variant="outline"
                          >
                            <ImageIcon className="h-4 w-4 mr-1" /> Add Image
                          </Button>
                        </div>
                        {productImages.length >= 32 && (
                          <p className="text-sm text-amber-600">Maximum number of images reached (32)</p>
                        )}
                      </div>
                      
                      {/* Image Gallery */}
                      {currentColorVariant && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium">
                            Images for {currentColorVariant.colorId} - {currentColorVariant.variantId}:
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {productImages
                              .filter(
                                (img) =>
                                  img.colorId === currentColorVariant.colorId &&
                                  img.variantId === currentColorVariant.variantId
                              )
                              .map((image, index) => (
                                <div key={index} className="relative border rounded-md overflow-hidden">
                                  <img
                                    src={image.url}
                                    alt={`Product ${index}`}
                                    className="w-full h-24 object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = "https://placehold.co/300x300?text=Error";
                                    }}
                                  />
                                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1 flex justify-between">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className={`h-8 w-8 p-0 ${
                                        image.isDefault ? "text-green-400" : "text-white"
                                      }`}
                                      onClick={() => handleSetDefaultImage(
                                        productImages.findIndex(
                                          (img) => img.url === image.url && 
                                          img.colorId === image.colorId && 
                                          img.variantId === image.variantId
                                        )
                                      )}
                                    >
                                      <CheckCircle2 className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className="h-8 w-8 p-0 text-white hover:text-red-400"
                                      onClick={() => handleRemoveImage(
                                        productImages.findIndex(
                                          (img) => img.url === image.url && 
                                          img.colorId === image.colorId && 
                                          img.variantId === image.variantId
                                        )
                                      )}
                                    >
                                      <Trash className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  {image.isDefault && (
                                    <div className="absolute top-0 left-0 bg-green-500 text-white text-xs px-1">
                                      Default
                                    </div>
                                  )}
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Combo Status */}
                      <div className="mt-6 space-y-2">
                        <h4 className="text-sm font-medium">Status:</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                          {form.getValues("colors").flatMap((color) =>
                            form.getValues("variants").map((variant) => {
                              const hasImages = productImages.some(
                                (img) => img.colorId === color && img.variantId === variant
                              );
                              return (
                                <div
                                  key={`${color}-${variant}`}
                                  className={`text-xs p-2 rounded-md ${
                                    hasImages
                                      ? "bg-green-100 text-green-800 border-green-200"
                                      : "bg-red-100 text-red-800 border-red-200"
                                  } border`}
                                >
                                  <span className="font-medium">{color} - {variant}:</span>{" "}
                                  {hasImages ? "Images added" : "No images"}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Product Description and Other Details */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter product description"
                          className="min-h-32"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="isSale"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>On Sale</FormLabel>
                          <FormDescription>
                            Mark this product as on sale
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="isNew"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>New Arrival</FormLabel>
                          <FormDescription>
                            Mark as a new arrival
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="stock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stock</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            placeholder="0"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="rating"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Rating (1-5)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          max="5"
                          step="0.1"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Product Specifications Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Product Specifications</h3>
                  
                  {/* Add New Section */}
                  <div className="p-4 border rounded-md space-y-4">
                    <div className="flex space-x-2">
                      <Input
                        placeholder="Enter section title (e.g., Display Features)"
                        value={newSectionTitle}
                        onChange={(e) => setNewSectionTitle(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        onClick={handleAddSpecificationSection}
                        variant="outline"
                      >
                        <Plus className="h-4 w-4 mr-1" /> Add Section
                      </Button>
                    </div>
                  </div>

                  {/* Specification Sections */}
                  {getFormSpecificationSections().map((section, sectionIndex) => (
                    <div key={sectionIndex} className="p-4 border rounded-md space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-medium">{section.title}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveSection(sectionIndex)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Add Specification to Section */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Specification Name</label>
                          <Input
                            placeholder="e.g., Resolution, Screen Size"
                            value={newSpecName}
                            onChange={(e) => setNewSpecName(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Specification Value</label>
                          <div className="flex space-x-2">
                            <Input
                              placeholder="e.g., 1080p, 15.6 inches"
                              value={newSpecValue}
                              onChange={(e) => setNewSpecValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddSpecification(sectionIndex);
                                }
                              }}
                            />
                            <Button
                              type="button"
                              onClick={() => handleAddSpecification(sectionIndex)}
                              variant="outline"
                            >
                              <Plus className="h-4 w-4 mr-1" /> Add
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Specifications Table */}
                      {section.specifications.length > 0 && (
                        <div className="mt-4">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Label
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Value
                                </th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Action
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {section.specifications.map((spec, specIndex) => (
                                <tr key={specIndex}>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                    {spec.name}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {spec.value}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleRemoveSpecification(sectionIndex, specIndex)}
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      <Trash className="h-4 w-4" />
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* For now we'll jump to the buttons */}
                <div className="flex justify-end space-x-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => navigate("/admin")}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-joy-red hover:bg-joy-red/90"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Updating Product..." : "Update Product"}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default AdminEditProduct;