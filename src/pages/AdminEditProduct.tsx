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
  const { categories } = useCategories();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [imageError, setImageError] = useState("");
  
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

  // Check if user is admin
  useEffect(() => {
    const isAdmin = localStorage.getItem("isAdmin") === "true";
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    
    if (!isLoggedIn || !isAdmin) {
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: "You must be logged in as an admin to access this page.",
      });
      navigate("/login");
    }
  }, [navigate, toast]);

  // Load product data
  useEffect(() => {
    const loadProduct = async () => {
      if (!id) return;
      
      try {
        // Get products from localStorage
        const productsDataString = localStorage.getItem("productsData");
        if (!productsDataString) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to load products data.",
          });
          return;
        }
        
        const productsData = JSON.parse(productsDataString);
        const product = productsData.find((p: any) => p.id.toString() === id.toString());
        
        if (!product) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Product not found.",
          });
          navigate("/admin");
          return;
        }
        
        // Prepare initial form values from product
        const formValues: ProductFormValues = {
          name: product.name || "",
          price: product.price || 0,
          originalPrice: product.originalPrice,
          description: product.description || "",
          categoryId: product.categoryId || getCategoryIdByName(product.category) || "",
          isSale: product.isSale || false,
          isNew: product.isNew || false,
          rating: product.rating || 5,
          colors: product.colors || [],
          variantType: product.variantType || "size",
          variants: product.variants || [],
          stock: product.stock || 0,
          specificationSections: product.specificationSections || [],
        };
        
        // Reset form with loaded product data
        form.reset(formValues);
        
        // Convert old specifications to new format if needed
        if (!product.specificationSections && product.specifications && product.specifications.length > 0) {
          // Create a default section with all specifications
          const defaultSection = {
            title: "General Specifications",
            specifications: product.specifications
          };
          
          form.setValue("specificationSections", [defaultSection]);
        }
        
        // Load product images if available
        if (product.variantImages) {
          const loadedImages: ProductImage[] = [];
          
          // Process variantImages into our flattened format
          Object.keys(product.variantImages).forEach(colorId => {
            Object.keys(product.variantImages[colorId]).forEach(variantId => {
              const imageUrls = product.variantImages[colorId][variantId];
              if (Array.isArray(imageUrls) && imageUrls.length > 0) {
                // Add each image to the array
                imageUrls.forEach((url, index) => {
                  loadedImages.push({
                    url,
                    isDefault: index === 0, // First image for this combo is default
                    colorId,
                    variantId
                  });
                });
              }
            });
          });
          
          setProductImages(loadedImages);
        } else if (product.images && product.images.length > 0) {
          // Handle legacy image format
          const firstColor = formValues.colors[0] || "";
          const firstVariant = formValues.variants[0] || "";
          
          if (firstColor && firstVariant) {
            const loadedImages = product.images.map((url: string, index: number) => ({
              url,
              isDefault: index === (product.defaultImageIndex || 0),
              colorId: firstColor,
              variantId: firstVariant
            }));
            
            setProductImages(loadedImages);
          }
        }
        
        setProductLoaded(true);
      } catch (error) {
        console.error("Error loading product:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load product data. Please try again.",
        });
      }
    };
    
    loadProduct();
  }, [id, toast, navigate, form]);
  
  // Helper to find category ID by name
  const getCategoryIdByName = (categoryName: string): string => {
    const category = categories.find(c => c.name === categoryName);
    return category ? category.id : "";
  };

  // Add a color to the product
  const handleAddColor = () => {
    if (!newColor.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a color name",
      });
      return;
    }

    const currentColors = form.getValues("colors");
    if (currentColors.includes(newColor.trim())) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "This color already exists",
      });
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

  // Handle adding a new image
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

  // Submit form handler
  const onSubmit = (data: ProductFormValues) => {
    // Validate that at least one image is provided
    if (productImages.length === 0) {
      setImageError("At least one product image is required");
      return;
    }
    
    // Check if each color-variant combination has at least one image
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
      setImageError(`Missing image for ${missingCombo.color} - ${missingCombo.variant}`);
      return;
    }
    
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
      if (productsByCategoryString) {
        const productsByCategory = JSON.parse(productsByCategoryString);
        
        // Find product in each category and update or remove it
        Object.keys(productsByCategory).forEach(catName => {
          const catProducts = productsByCategory[catName];
          const prodIndex = catProducts.findIndex((p: any) => p.id.toString() === id?.toString());
          
          if (prodIndex !== -1) {
            // If product is in this category but category has changed, remove it
            if (catName !== categoryName) {
              productsByCategory[catName].splice(prodIndex, 1);
            } else {
              // Update it in the current category
              productsByCategory[catName][prodIndex] = updatedProduct;
            }
          }
        });
        
        // If the product category changed, make sure to add it to the new category
        if (!productsByCategory[categoryName]) {
          productsByCategory[categoryName] = [];
        }
        
        // Check if the product exists in the new category
        const existsInNewCategory = productsByCategory[categoryName].some(
          (p: any) => p.id.toString() === id?.toString()
        );
        
        if (!existsInNewCategory) {
          productsByCategory[categoryName].push(updatedProduct);
        }
        
        localStorage.setItem("products", JSON.stringify(productsByCategory));
      }
      
      toast({
        title: "Success!",
        description: `${data.name} has been updated successfully.`,
      });
      
      // Navigate back to admin products page
      setTimeout(() => {
        navigate("/admin");
      }, 2000);
    } catch (error) {
      console.error("Error updating product:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update product. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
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
                              setImageError("");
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
                        {imageError && (
                          <p className="text-sm font-medium text-destructive">{imageError}</p>
                        )}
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