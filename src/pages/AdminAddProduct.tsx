import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
import { showErrorToast } from "@/components/ErrorToast";
import { useCategories } from "@/contexts/CategoryContext";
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
  // New fields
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

const AdminAddProduct = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { categories, refreshCategories } = useCategories();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [imageError, setImageError] = useState("");
  
  // New state variables for colors and variants
  const [newColor, setNewColor] = useState("");
  const [variantOptions, setVariantOptions] = useState<string[]>([]);
  const [newVariantOption, setNewVariantOption] = useState("");
  const [currentColorVariant, setCurrentColorVariant] = useState<{colorId: string, variantId: string} | null>(null);
  
  // New state variables for specifications
  const [newSpecName, setNewSpecName] = useState("");
  const [newSpecValue, setNewSpecValue] = useState("");
  const [newSectionTitle, setNewSectionTitle] = useState("");

  // Refresh categories when component mounts, but don't do this on every render
  useEffect(() => {
    // Only refresh categories once when component mounts
    const loadCategories = async () => {
      console.log("AdminAddProduct: Refreshing categories from server");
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
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: "You must be logged in as an admin to access this page.",
      });
      navigate("/login");
    }
  }, [navigate, toast]);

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
      // New default values
      colors: [],
      variantType: "size",
      variants: [],
      stock: 10, // Default stock value
      specificationSections: [], // Initialize empty specification sections array
    },
  });

  // Add a color to the product
  const handleAddColor = () => {
    if (!newColor.trim()) {
      showErrorToast("Please enter a color name");
      return;
    }

    const currentColors = form.getValues("colors");
    if (currentColors.includes(newColor.trim())) {
      showErrorToast("This color already exists");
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
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a variant option",
      });
      return;
    }

    const currentVariants = form.getValues("variants");
    if (currentVariants.includes(newVariantOption.trim())) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "This variant option already exists",
      });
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

  // Handle adding a new image to the collection for a specific color-variant combo
  const handleAddImage = () => {
    // Basic URL validation
    if (!newImageUrl.trim()) {
      setImageError("Please enter an image URL");
      return;
    }
    
    if (!newImageUrl.match(/^https?:\/\/.+\..+/i)) {
      setImageError("Please enter a valid URL");
      return;
    }
    
    if (productImages.length >= 32) {
      setImageError("Maximum 32 images allowed");
      return;
    }
    
    // Check if we have a color-variant selection
    if (!currentColorVariant) {
      setImageError("Please select a color and variant combination first");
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
    setImageError("");
  };

  // Handle removing an image
  const handleRemoveImage = (index: number) => {
    const newImages = [...productImages];
    const removedImage = newImages.splice(index, 1)[0];
    
    // If we removed the default image, make the first remaining image the default
    if (removedImage.isDefault && newImages.length > 0) {
      newImages[0].isDefault = true;
    }
    
    setProductImages(newImages);
  };

  // Handle setting an image as default
  const handleSetDefaultImage = (index: number) => {
    if (index < 0 || index >= productImages.length) return;
    
    const imageToSetDefault = productImages[index];
    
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
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a section title",
      });
      return;
    }

    const currentSections = form.getValues("specificationSections") || [];
    
    // Check if this section title already exists
    if (currentSections.some(section => section.title.toLowerCase() === newSectionTitle.trim().toLowerCase())) {
      toast({
        variant: "destructive",
        title: "Error",
        description: `A section with title "${newSectionTitle}" already exists.`,
      });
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
      toast({
        variant: "destructive",
        title: "Error",
        description: "Both specification name and value are required.",
      });
      return;
    }

    const currentSections = form.getValues("specificationSections") || [];
    const currentSection = currentSections[sectionIndex];
    
    // Check if this specification name already exists in the section
    if (currentSection.specifications.some(spec => spec.name.toLowerCase() === newSpecName.trim().toLowerCase())) {
      toast({
        variant: "destructive",
        title: "Error",
        description: `A specification with name "${newSpecName}" already exists in this section.`,
      });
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

  const onSubmit = (data: ProductFormValues) => {
    // Validate that we have at least one image
    if (productImages.length === 0) {
      setImageError("Please add at least one product image");
      return;
    }
    
    // Check that there's a default image
    if (!productImages.some(img => img.isDefault)) {
      setProductImages(prev => {
        const updated = [...prev];
        updated[0].isDefault = true;
        return updated;
      });
    }
    
    // Refresh categories to ensure we have the most up-to-date list
    refreshCategories().then(() => {
      setIsSubmitting(true);
    
      try {
        // Get existing products from localStorage
        const productsString = localStorage.getItem("productsData");
        const allProducts = productsString ? JSON.parse(productsString) : [];
        
        // Find the category name from the selected category ID
        const selectedCategory = categories.find(cat => cat.id === data.categoryId);
        const categoryName = selectedCategory ? selectedCategory.name : "Uncategorized";
        
        // Generate a unique ID for the new product
        const productId = Date.now().toString();
        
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
        
        // Create the new product object
        const newProduct = {
          id: productId,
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
          reviewCount: 0, // New products start with 0 reviews
          inStock: true, // Add inStock property for proper filtering
          // New properties
          colors: data.colors,
          variantType: data.variantType,
          variants: data.variants,
          variantImages: groupedImages,
          stock: data.stock,
          specificationSections: data.specificationSections || [],
        };
        
        // Add the new product to the category array
        allProducts.push(newProduct);
        
        // Save all products back to localStorage
        localStorage.setItem("productsData", JSON.stringify(allProducts));
        
        // Log for debugging
        console.log("Product added successfully:", newProduct);
        console.log("All products data:", allProducts);
        
        toast({
          title: "Success!",
          description: `${data.name} has been added to the ${categoryName} category.`,
        });
        
        // Reset form and navigate
        form.reset();
        setProductImages([]);
        setTimeout(() => {
          navigate("/admin");
        }, 2000);
      } catch (error) {
        console.error("Error adding product:", error);
        setImageError("Failed to add product. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    });
  };

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8 flex items-center justify-center">
            <div className="bg-joy-red/10 rounded-full p-3 mr-3">
              <PackagePlus className="h-8 w-8 text-joy-red" />
            </div>
            <h1 className="text-3xl font-bold">Add New Product</h1>
          </div>
          
          <div className="bg-white shadow-lg rounded-lg p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                        <FormLabel>Price* ($)</FormLabel>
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
                        <FormLabel>Original Price ($) (Optional for sale items)</FormLabel>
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
                <FormField
                  control={form.control}
                  name="colors"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Colors*</FormLabel>
                      <FormDescription>
                        Add at least one color for this product (e.g., Red, Blue, Black)
                      </FormDescription>
                      
                      <div className="flex mt-2">
                        <Input
                          placeholder="Enter color name"
                          value={newColor}
                          onChange={(e) => setNewColor(e.target.value)}
                          className="flex-1 mr-2"
                        />
                        <Button 
                          type="button" 
                          onClick={handleAddColor}
                        >
                          <Plus className="h-4 w-4 mr-1" /> Add Color
                        </Button>
                      </div>
                      
                      {field.value.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {field.value.map((color, index) => (
                            <div 
                              key={index} 
                              className="px-3 py-1 bg-gray-100 rounded-full flex items-center gap-2"
                            >
                              <span>{color}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveColor(color)}
                                className="text-gray-500 hover:text-red-500"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Variant Type Selection */}
                <FormField
                  control={form.control}
                  name="variantType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Variant Type*</FormLabel>
                      <FormDescription>
                        Choose how you want to display product variants
                      </FormDescription>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="flex flex-col space-y-1"
                        >
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="size" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              Size (S, M, L, XL, etc.)
                            </FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="sizeInches" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              Size (in inches)
                            </FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="weight" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              Weight (kg or lb)
                            </FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="screenSize" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              Screen Size (in inches)
                            </FormLabel>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Variant Options */}
                <FormField
                  control={form.control}
                  name="variants"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Variant Options*</FormLabel>
                      <FormDescription>
                        {form.watch("variantType") === "size" && "Enter size options (e.g., S, M, L, XL)"}
                        {form.watch("variantType") === "weight" && "Enter weight options (e.g., 1kg, 2kg, 3kg)"}
                        {form.watch("variantType") === "screenSize" && "Enter screen size options (e.g., 13\", 15\", 17\")"}
                        {form.watch("variantType") === "sizeInches" && "Enter size in inches (e.g., 24\", 28\", 32\")"}
                      </FormDescription>
                      
                      <div className="flex mt-2">
                        <Input
                          placeholder={`Enter ${form.watch("variantType")} option`}
                          value={newVariantOption}
                          onChange={(e) => setNewVariantOption(e.target.value)}
                          className="flex-1 mr-2"
                        />
                        <Button 
                          type="button" 
                          onClick={handleAddVariantOption}
                        >
                          <Plus className="h-4 w-4 mr-1" /> Add Option
                        </Button>
                      </div>
                      
                      {field.value.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {field.value.map((variant, index) => (
                            <div 
                              key={index} 
                              className="px-3 py-1 bg-gray-100 rounded-full flex items-center gap-2"
                            >
                              <span>{variant}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveVariantOption(variant)}
                                className="text-gray-500 hover:text-red-500"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Product Images Section */}
                {form.watch("colors").length > 0 && form.watch("variants").length > 0 && (
                  <div className="space-y-4">
                    <div>
                      <FormLabel>Product Images*</FormLabel>
                      <FormDescription>
                        Add at least one image for each color and variant combination.
                      </FormDescription>
                      
                      {/* Color-Variant Selector */}
                      <div className="mt-4 border rounded-md p-4">
                        <h3 className="font-medium mb-2">Select Color-Variant Combination for Images</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <h4 className="text-sm font-medium mb-2">Color</h4>
                            <div className="flex flex-wrap gap-2">
                              {form.watch("colors").map((color) => (
                                <Button
                                  key={color}
                                  type="button"
                                  variant={currentColorVariant?.colorId === color ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => setImageUploadTarget(
                                    color, 
                                    currentColorVariant?.variantId || form.watch("variants")[0]
                                  )}
                                >
                                  {color}
                                </Button>
                              ))}
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="text-sm font-medium mb-2">
                              {form.watch("variantType") === "size" && "Size"}
                              {form.watch("variantType") === "weight" && "Weight"}
                              {form.watch("variantType") === "screenSize" && "Screen Size"}
                              {form.watch("variantType") === "sizeInches" && "Size Inches"}
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {form.watch("variants").map((variant) => (
                                <Button
                                  key={variant}
                                  type="button"
                                  variant={currentColorVariant?.variantId === variant ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => setImageUploadTarget(
                                    currentColorVariant?.colorId || form.watch("colors")[0],
                                    variant
                                  )}
                                >
                                  {variant}
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                        
                        {currentColorVariant && (
                          <div className="p-3 bg-gray-50 rounded-md">
                            <p className="text-sm font-medium">
                              Uploading images for: {currentColorVariant.colorId} - {currentColorVariant.variantId}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      {/* Image Upload */}
                      {currentColorVariant && (
                        <>
                          <div className="flex mt-4">
                            <Input
                              placeholder="Enter image URL"
                              value={newImageUrl}
                              onChange={(e) => {
                                setNewImageUrl(e.target.value);
                                setImageError("");
                              }}
                              className="flex-1 mr-2"
                            />
                            <Button 
                              type="button" 
                              onClick={handleAddImage}
                              disabled={productImages.length >= 32}
                            >
                              <Plus className="h-4 w-4 mr-1" /> Add Image
                            </Button>
                          </div>
                          {imageError && <p className="text-red-500 text-sm mt-1">{imageError}</p>}
                        </>
                      )}
                      
                      {/* Image Gallery - filtered by current color and variant */}
                      {currentColorVariant && productImages.filter(
                        img => img.colorId === currentColorVariant.colorId && 
                               img.variantId === currentColorVariant.variantId
                      ).length > 0 && (
                        <div className="mt-4">
                          <h4 className="text-sm font-medium mb-2">
                            Images for {currentColorVariant.colorId} - {currentColorVariant.variantId}
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {productImages
                              .filter(img => 
                                img.colorId === currentColorVariant.colorId && 
                                img.variantId === currentColorVariant.variantId
                              )
                              .map((image, index) => (
                                <div 
                                  key={index} 
                                  className={`relative rounded-md overflow-hidden border ${
                                    image.isDefault ? 'border-joy-red' : 'border-gray-200'
                                  }`}
                                >
                                  <img 
                                    src={image.url} 
                                    alt={`Product image for ${image.colorId} - ${image.variantId}`} 
                                    className="w-full h-24 object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150?text=Error';
                                    }}
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                                    <div className="flex space-x-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          // Set as default for this color-variant combination
                                          const updatedImages = productImages.map(img => ({
                                            ...img,
                                            isDefault: img.colorId === image.colorId && 
                                                      img.variantId === image.variantId ? 
                                                      img === image : img.isDefault
                                          }));
                                          setProductImages(updatedImages);
                                        }}
                                        className={`bg-white p-1 rounded-full ${image.isDefault ? 'text-joy-red' : 'text-gray-600'}`}
                                        disabled={image.isDefault}
                                        title="Set as default image"
                                      >
                                        <CheckCircle2 className="h-5 w-5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const imgIndex = productImages.findIndex(img => img === image);
                                          if (imgIndex >= 0) {
                                            handleRemoveImage(imgIndex);
                                          }
                                        }}
                                        className="bg-white p-1 rounded-full text-gray-600 hover:text-red-500"
                                        title="Remove image"
                                      >
                                        <X className="h-5 w-5" />
                                      </button>
                                    </div>
                                  </div>
                                  {image.isDefault && (
                                    <div className="absolute top-0 left-0 bg-joy-red text-white text-xs px-2 py-1 rounded-br-md">
                                      Default
                                    </div>
                                  )}
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Combinations Status */}
                      <div className="mt-6 bg-gray-50 p-4 rounded-md">
                        <h4 className="font-medium mb-2">Color-Variant Combinations</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {form.watch("colors").map(color => 
                            form.watch("variants").map(variant => {
                              const hasImages = productImages.some(
                                img => img.colorId === color && img.variantId === variant
                              );
                              return (
                                <div 
                                  key={`${color}-${variant}`}
                                  className={`p-2 rounded-md text-sm ${hasImages ? 'bg-green-100' : 'bg-red-100'}`}
                                  onClick={() => setImageUploadTarget(color, variant)}
                                  style={{ cursor: 'pointer' }}
                                >
                                  <div className="flex items-center justify-between">
                                    <span>{color} - {variant}</span>
                                    {hasImages ? (
                                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                                    ) : (
                                      <X className="h-4 w-4 text-red-600" />
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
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
                  {form.getValues("specificationSections")?.map((section, sectionIndex) => (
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
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="isSale"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-start space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="h-4 w-4"
                          />
                        </FormControl>
                        <FormLabel className="font-normal">On Sale</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="isNew"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-start space-x-3 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="h-4 w-4"
                          />
                        </FormControl>
                        <FormLabel className="font-normal">New Arrival</FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="rating"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rating (1-5)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1" 
                            max="5" 
                            step="1" 
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                {/* Stock Field */}
                <FormField
                  control={form.control}
                  name="stock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Stock*</FormLabel>
                      <FormDescription>
                        Enter the available quantity of this product
                      </FormDescription>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0"
                          step="1"
                          placeholder="10"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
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
                    {isSubmitting ? "Adding Product..." : "Add Product"}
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

export default AdminAddProduct;
