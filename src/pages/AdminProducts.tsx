import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Package, PackagePlus, Trash2, AlertCircle, Edit, Eye } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useAuth } from "@/contexts/AuthContext";
import apiServices from "@/lib/api/apiServices";
import { useToast } from "@/hooks/use-toast";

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
  seller?: string;
}

const AdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Check user authorization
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
    
    // Allow access to users who are either company owners or admins
    const hasAdminAccess = isCompany;
    
    if (!isLoggedIn || !hasAdminAccess) {
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: "You must be logged in as an admin to access this page.",
      });
      navigate("/login");
      return;
    }
    
    loadProducts();
  }, [user]);

  const loadProducts = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      console.log("Fetching products for admin user:", user._id);      // Fetch products from MongoDB through API using the specific endpoint for authenticated user's products
      const response = await apiServices.productAPI.getMyProducts('', '', 1, 100);
      
      if (response.data && response.data.products) {
        console.log(`Found ${response.data.products.length} products for user ${user._id}`);
        
        // Transform the API response to match our Product interface
        const filteredProducts = response.data.products.map((product: any) => ({
          id: product._id || product.id,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.images?.[0] || product.image || "/placeholder.svg",
          category: product.category,
          isSale: product.isSale || (product.price < (product.originalPrice || product.price * 1.2)),
          isNew: product.isNew || (new Date(product.createdAt).getTime() > Date.now() - (30 * 24 * 60 * 60 * 1000)),
          rating: product.rating || 0,
          stock: product.stock || 0,
          description: product.description || "",
          seller: product.user
        }));
        
        setProducts(filteredProducts);
      } else {
        console.log("No products found or invalid response format");
        setProducts([]);
      }
      setLoading(false);
    } catch (err) {
      console.error("Error fetching products:", err);
      setError("Failed to load products. Please try again.");
      setLoading(false);
    }
  };
  
  const handleDeleteClick = (product: Product) => {
    setProductToDelete(product);
    setIsDeleteDialogOpen(true);
  };
    const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    
    try {      // Debug: Log user and token information
      console.log('Delete Product Debug:', {
        user: user,
        accessToken: user?.accessToken ? 'Token exists' : 'No token',
        productId: productToDelete.id,
        userRole: user?.isAdmin ? 'Admin' : 'Regular user'
      });
      
      // Also check localStorage for debugging
      const userInfo = localStorage.getItem('userInfo');
      const userSession = localStorage.getItem('userSession');
      console.log('localStorage debug:', {
        userInfo: userInfo ? 'exists' : 'missing',
        userSession: userSession ? 'exists' : 'missing'
      });
      
      if (userInfo) {
        try {
          const parsed = JSON.parse(userInfo);
          console.log('userInfo has accessToken:', !!parsed.accessToken);
        } catch (e) {
          console.error('Error parsing userInfo:', e);
        }
      }
      
      // Create auth header with user token
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${user?.accessToken}`
      };
      
      console.log('Request headers:', {
        'Content-Type': headers['Content-Type'],
        'Authorization': headers.Authorization ? 'Bearer [token exists]' : 'Missing'
      });      // Try deletion using the API service which handles auth automatically
      console.log('Attempting delete with apiServices...');
      await apiServices.productAPI.deleteProduct(productToDelete.id);
      
      // Update products state
      setProducts(prevProducts => 
        prevProducts.filter(p => p.id.toString() !== productToDelete.id.toString())
      );
      
      // Show success toast
      toast({
        title: "Success",
        description: `${productToDelete.name} has been deleted successfully`,
      });
      
      // Close the dialog
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    } catch (error) {
      console.error("Error deleting product:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete product. Please try again.",
      });
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">My Products</h1>
          <Button asChild variant="default" className="bg-joy-red hover:bg-joy-red/90">
            <Link to="/admin/add-product" className="flex items-center gap-2">
              <PackagePlus size={18} />
              Add New Product
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading products...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-500">{error}</p>
          </div>
        ) : (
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
                      <TableCell>{"★".repeat(Math.floor(product.rating))}{"☆".repeat(5 - Math.floor(product.rating))}</TableCell>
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
                      No products found. Add your first product by clicking the "Add New Product" button.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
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
