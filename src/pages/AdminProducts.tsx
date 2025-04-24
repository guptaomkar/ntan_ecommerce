import React from "react";
import { Link } from "react-router-dom";
import { Package, PackagePlus, Trash2, AlertCircle, Edit, Eye } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Product {
  id: string | number;
  name: string;
  price: number;
  image: string;
  category: string;
  categoryId?: string;
  rating: number;
  inStock?: boolean;
  originalPrice?: number;
  isSale?: boolean;
  isNew?: boolean;
  description?: string;
  stock?: number;
}

const AdminProducts = () => {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [productToDelete, setProductToDelete] = React.useState<Product | null>(null);

  React.useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = () => {
    const productsString = localStorage.getItem("productsData");
    if (productsString) {
      const productsData = JSON.parse(productsString);
      setProducts(productsData);
    }
  };
  
  const handleDeleteClick = (product: Product) => {
    setProductToDelete(product);
    setIsDeleteDialogOpen(true);
  };
  
  const confirmDeleteProduct = () => {
    if (!productToDelete) return;
    
    try {
      // Remove from productsData
      const productsDataString = localStorage.getItem("productsData");
      if (productsDataString) {
        let productsData = JSON.parse(productsDataString);
        productsData = productsData.filter((p: Product) => 
          p.id.toString() !== productToDelete.id.toString()
        );
        localStorage.setItem("productsData", JSON.stringify(productsData));
      }
      
      // Remove from products by category
      const productsString = localStorage.getItem("products");
      if (productsString) {
        const products = JSON.parse(productsString);
        
        // Iterate through categories to find and remove the product
        Object.keys(products).forEach(category => {
          products[category] = products[category].filter(
            (p: Product) => p.id.toString() !== productToDelete.id.toString()
          );
        });
        
        localStorage.setItem("products", JSON.stringify(products));
      }
      
      // Update products state
      setProducts(prevProducts => 
        prevProducts.filter(p => p.id.toString() !== productToDelete.id.toString())
      );
      
      // Show success toast
      toast.success(`${productToDelete.name} has been deleted successfully`);
      
      // Close the dialog
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error("Failed to delete product. Please try again.");
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">All Products</h1>
          <Button asChild variant="default" className="bg-joy-red hover:bg-joy-red/90">
            <Link to="/admin/add-product" className="flex items-center gap-2">
              <PackagePlus size={18} />
              Add New Product
            </Link>
          </Button>
        </div>

        <div className="bg-white rounded-lg shadow">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length > 0 ? (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded-md"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.category || product.categoryId}</TableCell>
                    <TableCell>₹{product.price.toFixed(2)}</TableCell>
                    <TableCell>
                      <span className={product.stock && product.stock < 5 ? "text-amber-600 font-medium" : ""}>
                        {product.stock || "N/A"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {product.isNew && (
                          <span className="bg-blue-100 text-blue-600 text-xs font-medium px-2 py-0.5 rounded-full">
                            New
                          </span>
                        )}
                        {product.isSale && (
                          <span className="bg-red-100 text-red-600 text-xs font-medium px-2 py-0.5 rounded-full">
                            Sale
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{"★".repeat(product.rating)}{"☆".repeat(5 - product.rating)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          asChild
                        >
                          <Link to={`/product/${product.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          asChild
                        >
                          <Link to={`/admin/edit-product/${product.id}`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleDeleteClick(product)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-4">
                    No products found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{productToDelete?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start space-x-2 bg-amber-50 p-3 rounded-md border border-amber-200">
            <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-700">
              Permanently deleting this product will remove it from all areas of the system, including any active carts that contain it.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDeleteProduct}>
              Delete Product
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Footer />
    </>
  );
};

export default AdminProducts;
