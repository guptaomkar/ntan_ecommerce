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
import { useCategories } from "@/contexts/CategoryContext";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PackagePlus, X, CheckCircle2, Image as ImageIcon, Plus } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

// Define a product image type
interface ProductImage {
  url: string;
  isDefault: boolean;
}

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
});

type ProductFormValues = z.infer<typeof productSchema>;

const AdminAddProduct = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { categories } = useCategories();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [imageError, setImageError] = useState("");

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
    },
  });

  // Handle adding a new image to the collection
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
    
    if (productImages.length >= 16) {
      setImageError("Maximum 16 images allowed");
      return;
    }
    
    // If this is the first image, make it default
    const isDefault = productImages.length === 0;
    
    setProductImages([...productImages, { url: newImageUrl, isDefault }]);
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
    const newImages = productImages.map((img, i) => ({
      ...img,
      isDefault: i === index
    }));
    setProductImages(newImages);
  };

  const onSubmit = (data: ProductFormValues) => {
    // Validate that at least one image is provided
    if (productImages.length === 0) {
      setImageError("At least one product image is required");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Get existing products from localStorage
      const productsString = localStorage.getItem("products");
      const allProducts = productsString ? JSON.parse(productsString) : {};
      
      // Generate a unique ID for the new product
      const productId = Date.now().toString();
      
      // Find the category name from the selected category ID
      const selectedCategory = categories.find(cat => cat.id === data.categoryId);
      const categoryName = selectedCategory ? selectedCategory.name : data.categoryId;
      
      // Find the default image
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
        description: data.description || "",
        isSale: data.isSale,
        isNew: data.isNew,
        rating: data.rating,
        inStock: true // Add inStock property for proper filtering
      };
      
      // Initialize the category array if it doesn't exist
      if (!allProducts[data.categoryId]) {
        allProducts[data.categoryId] = [];
      }
      
      // Add the new product to the category array
      allProducts[data.categoryId].push(newProduct);
      
      // Save all products back to localStorage
      localStorage.setItem("products", JSON.stringify(allProducts));
      
      // Also save to productsData for immediate access
      const productsDataString = localStorage.getItem("productsData");
      const productsData = productsDataString ? JSON.parse(productsDataString) : [];
      productsData.push(newProduct);
      localStorage.setItem("productsData", JSON.stringify(productsData));
      
      // Log for debugging
      console.log("Product added successfully:", newProduct);
      console.log("All products data:", productsData);
      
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
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to add product. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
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
                
                {/* Product Images Section */}
                <div className="space-y-4">
                  <div>
                    <FormLabel>Product Images* (1-16 images)</FormLabel>
                    <FormDescription>
                      Add up to 16 images. One image must be marked as default.
                    </FormDescription>
                    
                    <div className="flex mt-2">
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
                        disabled={productImages.length >= 16}
                      >
                        <Plus className="h-4 w-4 mr-1" /> Add
                      </Button>
                    </div>
                    {imageError && <p className="text-red-500 text-sm mt-1">{imageError}</p>}
                    
                    {/* Image Gallery */}
                    {productImages.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {productImages.map((image, index) => (
                          <div 
                            key={index} 
                            className={`relative rounded-md overflow-hidden border ${
                              image.isDefault ? 'border-joy-red' : 'border-gray-200'
                            }`}
                          >
                            <img 
                              src={image.url} 
                              alt={`Product image ${index + 1}`} 
                              className="w-full h-24 object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150?text=Error';
                              }}
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                              <div className="flex space-x-2">
                                <button
                                  type="button"
                                  onClick={() => handleSetDefaultImage(index)}
                                  className={`bg-white p-1 rounded-full ${image.isDefault ? 'text-joy-red' : 'text-gray-600'}`}
                                  disabled={image.isDefault}
                                  title="Set as default image"
                                >
                                  <CheckCircle2 className="h-5 w-5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(index)}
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
                    )}
                  </div>
                </div>
                
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter product description" 
                          className="min-h-[100px]"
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
