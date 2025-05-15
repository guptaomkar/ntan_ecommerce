import React from "react";
import { useState, useEffect, useMemo, Fragment } from "react";
import { PlusCircle, Pencil, Trash2, BarChart3, Users, ShoppingBag, CreditCard, LayersIcon, CheckCircle, XCircle, Store } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCategories, Category } from "@/contexts/CategoryContext";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import axios from 'axios';
import apiServices from "@/lib/api/apiServices";

// Create a simple inline implementation of the required API methods
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Simple inline implementation of adminRequestAPI
const adminRequestAPI = {
  getAllRequests: (status = '', page = 1, pageSize = 10) => {
    let url = `/admin-requests?page=${page}&pageSize=${pageSize}`;
    if (status) url += `&status=${status}`;
    return api.get(url);
  },
  approveRequest: (requestId, tag = 'New Seller') => 
    api.put(`/admin-requests/${requestId}/approve`, { tag }),
  rejectRequest: (requestId) => 
    api.put(`/admin-requests/${requestId}/reject`),
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const CompanyDashboard = () => {
  const { categories, addCategory, deleteCategory, updateCategory } = useCategories();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    path: '',
    image: '',
    bannerImage: ''
  });
  
  const [pendingAdmins, setPendingAdmins] = useState<any[]>([]);
  const [approvedAdmins, setApprovedAdmins] = useState<any[]>([]);
  const [expandedAdminId, setExpandedAdminId] = useState<string | null>(null);
  const [adminSalesData, setAdminSalesData] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    activeUsers: 0
  });
  
  // For chart data
  const [productsByCategory, setProductsByCategory] = useState<any[]>([]);
  
  useEffect(() => {
    // Load pending admin requests from database
    fetchPendingAdminRequests();
    
    // Load approved admins
    fetchApprovedAdmins();
    
    // Calculate metrics
    calculateMetrics();
    
    // Generate product by category data
    generateProductsByCategoryData();
  }, []);
  
  const fetchPendingAdminRequests = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Get user session from localStorage for the token
      const userSessionString = localStorage.getItem('userSession');
      let accessToken = '';
      
      if (userSessionString) {
        const userSession = JSON.parse(userSessionString);
        accessToken = userSession?.user?.accessToken;
      }
      
      if (!accessToken) {
        throw new Error('No authorization token available');
      }
      
      const response = await api.get('/admin-requests?status=pending', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      console.log('Admin requests from API:', response.data.requests);
      
      // Map id to _id to ensure consistency
      const requests = (response.data.requests || []).map(admin => {
        // If admin already has _id, use it, otherwise use id as _id
        if (!admin._id && admin.id) {
          admin._id = admin.id;
        }
        return admin;
      });
      
      setPendingAdmins(requests);
    } catch (err) {
      console.error("Error fetching admin requests:", err);
      setError("Failed to load admin requests. Please try again.");
      // Fallback to empty array if API request fails
      setPendingAdmins([]);
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchApprovedAdmins = async () => {
    setIsLoading(true);
    
    try {
      // Get token from session
      const userSessionString = localStorage.getItem('userSession');
      let accessToken = '';
      
      if (userSessionString) {
        const userSession = JSON.parse(userSessionString);
        accessToken = userSession?.user?.accessToken;
      }
      
      if (!accessToken) {
        throw new Error('No authorization token available');
      }
      
      // Fetch all users - remove duplicate /api prefix
      const response = await api.get('/users', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      // Filter users who are approved admins (isCompany=true, isAdmin=false)
      const admins = response.data.filter((user: any) => 
        user.isCompany === true && user.isAdmin === false
      );
      
      console.log('Approved admins:', admins);
      setApprovedAdmins(admins);
    } catch (err) {
      console.error("Error fetching approved admins:", err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const calculateMetrics = () => {
    // Get all orders
    const ordersString = localStorage.getItem('userOrders');
    let orders = [];
    if (ordersString) {
      try {
        orders = JSON.parse(ordersString);
      } catch (e) {
        console.error("Error parsing orders:", e);
      }
    }
    
    // Get all products
    const productsString = localStorage.getItem('productsData');
    let products = [];
    if (productsString) {
      try {
        products = JSON.parse(productsString);
      } catch (e) {
        console.error("Error parsing products:", e);
      }
    }
    
    // Set initial metrics with placeholders
    setMetrics({
      totalRevenue: 0,
      totalOrders: orders.length,
      totalProducts: products.length,
      activeUsers: 0
    });
    
    // Fetch total revenue from API
    const fetchTotalRevenue = async () => {
      try {
        // Get user session from localStorage
        const userSessionString = localStorage.getItem('userSession');
        
        if (!userSessionString) {
          console.error('No user session found');
          return;
        }
        
        const userSession = JSON.parse(userSessionString);
        const accessToken = userSession?.user?.accessToken;
        
        if (!accessToken) {
          console.error('No access token found in user session');
          return;
        }
        
        // Use the API service to get total revenue
        const response = await apiServices.transactionAPI.getTotalRevenue();
        
        if (response.data && typeof response.data.totalRevenue === 'number') {
          // Update metrics with actual total revenue
          setMetrics(prevMetrics => ({
            ...prevMetrics,
            totalRevenue: response.data.totalRevenue
          }));
        } else {
          console.error('Failed to fetch total revenue:', response);
        }
      } catch (error) {
        console.error('Error fetching total revenue:', error);
      }
    };
    
    // Fetch active users count from database
    const fetchActiveUsers = async () => {
      try {
        // Get user session from localStorage
        const userSessionString = localStorage.getItem('userSession');
        
        if (!userSessionString) {
          console.error('No user session found');
          return;
        }
        
        const userSession = JSON.parse(userSessionString);
        const accessToken = userSession?.user?.accessToken;
        
        if (!accessToken) {
          console.error('No access token found in user session');
          return;
        }
        
        const response = await fetch('/api/users/count', {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          // Update metrics with actual user count
          setMetrics(prevMetrics => ({
            ...prevMetrics,
            activeUsers: data.count
          }));
        } else {
          console.error('Failed to fetch user count:', await response.text());
        }
      } catch (error) {
        console.error('Error fetching user count:', error);
      }
    };
    
    fetchTotalRevenue();
    fetchActiveUsers();
  };
  
  const generateProductsByCategoryData = () => {
    // Get all products
    const productsString = localStorage.getItem('productsData');
    let products = [];
    if (productsString) {
      try {
        products = JSON.parse(productsString);
      } catch (e) {
        console.error("Error parsing products:", e);
        products = [];
      }
    }
    
    // Group products by category
    const categoryCount = {};
    categories.forEach(cat => {
      categoryCount[cat.name] = 0;
    });
    
    products.forEach(product => {
      if (product.category && categoryCount[product.category] !== undefined) {
        categoryCount[product.category]++;
      }
    });
    
    const chartData = Object.keys(categoryCount).map(category => ({
      name: category,
      value: categoryCount[category]
    }));
    
    setProductsByCategory(chartData);
  };
  
  const handleCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCategoryFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddCategory = () => {
    if (!categoryFormData.name || !categoryFormData.image || !categoryFormData.bannerImage) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    const path = `/category/${categoryFormData.name.toLowerCase().replace(/\s+/g, '-')}`;
    
    addCategory({
      name: categoryFormData.name,
      path: path,
      image: categoryFormData.image,
      bannerImage: categoryFormData.bannerImage
    });
    
    setCategoryFormData({ name: '', path: '', image: '', bannerImage: '' });
    setOpen(false);
    toast.success(`Category "${categoryFormData.name}" has been added`);
    
    // Update chart data
    setTimeout(generateProductsByCategoryData, 500);
  };

  const handleEditClick = (category: Category) => {
    setCurrentCategory(category);
    setCategoryFormData({
      name: category.name,
      path: category.path,
      image: category.image,
      bannerImage: category.bannerImage
    });
    setEditOpen(true);
  };

  const handleUpdateCategory = () => {
    if (!currentCategory) return;
    if (!categoryFormData.name || !categoryFormData.image || !categoryFormData.bannerImage) {
      toast.error('Please fill in all required fields');
      return;
    }

    const path = `/category/${categoryFormData.name.toLowerCase().replace(/\s+/g, '-')}`;
    
    updateCategory(currentCategory.id, {
      name: categoryFormData.name,
      path: path,
      image: categoryFormData.image,
      bannerImage: categoryFormData.bannerImage
    });
    
    setEditOpen(false);
    setCurrentCategory(null);
    setCategoryFormData({ name: '', path: '', image: '', bannerImage: '' });
    toast.success(`Category "${categoryFormData.name}" has been updated`);
    
    // Update chart data
    setTimeout(generateProductsByCategoryData, 500);
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete the "${name}" category?`)) {
      deleteCategory(id);
      toast.success(`Category "${name}" has been deleted`);
      
      // Update chart data
      setTimeout(generateProductsByCategoryData, 500);
    }
  };
  
  const approveAdmin = async (adminId: string, isBestSeller: boolean) => {
    setIsLoading(true);
    
    try {
      // Get token from session
      const userSessionString = localStorage.getItem('userSession');
      let accessToken = '';
      
      if (userSessionString) {
        const userSession = JSON.parse(userSessionString);
        accessToken = userSession?.user?.accessToken;
      }
      
      if (!accessToken) {
        throw new Error('No authorization token available');
      }
      
      const tag = isBestSeller ? 'Best Seller' : 'New Seller';
      
      // Make sure adminId is not undefined
      if (!adminId) {
        throw new Error('Admin ID is undefined');
      }
      
      await api.put(`/admin-requests/${adminId}/approve`, { tag }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      // Update local state to reflect the change
      setPendingAdmins(prev => prev.filter(admin => admin._id !== adminId));
      
      toast.success("Admin approved successfully");
    } catch (err) {
      console.error("Error approving admin request:", err);
      toast.error("Failed to approve admin. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  
  const rejectAdmin = async (adminId: string) => {
    setIsLoading(true);
    
    try {
      // Get token from session
      const userSessionString = localStorage.getItem('userSession');
      let accessToken = '';
      
      if (userSessionString) {
        const userSession = JSON.parse(userSessionString);
        accessToken = userSession?.user?.accessToken;
      }
      
      if (!accessToken) {
        throw new Error('No authorization token available');
      }
      
      // Make sure adminId is not undefined
      if (!adminId) {
        throw new Error('Admin ID is undefined');
      }
      
      await api.put(`/admin-requests/${adminId}/reject`, {}, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      // Update local state to reflect the change
      setPendingAdmins(prev => prev.filter(admin => admin._id !== adminId));
      
      toast.success("Admin request rejected");
    } catch (err) {
      console.error("Error rejecting admin request:", err);
      toast.error("Failed to reject admin. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };
  
  const toggleAdminDetails = async (adminId: string) => {
    if (expandedAdminId === adminId) {
      setExpandedAdminId(null);
    } else {
      setExpandedAdminId(adminId);
      
      // Fetch admin's total sales when expanding the details
      if (!adminSalesData[adminId]) {
        try {
          // Get user session from localStorage for the token
          const userSessionString = localStorage.getItem('userSession');
          let accessToken = '';
          
          if (userSessionString) {
            const userSession = JSON.parse(userSessionString);
            accessToken = userSession?.user?.accessToken;
          }
          
          if (!accessToken) {
            console.error('No authorization token available');
            return;
          }
          
          // Get seller transactions for this admin
          const response = await apiServices.transactionAPI.getSellerTransactions(adminId);
          
          if (response.data) {
            // Calculate total sales from transactions
            let totalSales = 0;
            
            response.data.forEach(transaction => {
              let amount = 0;
              
              if (typeof transaction.amount === 'number' && !isNaN(transaction.amount)) {
                amount = transaction.amount;
              } else if (typeof transaction.amount === 'string') {
                amount = parseFloat(transaction.amount) || 0;
              }
              
              totalSales += amount;
            });
            
            // Update the admin sales data state
            setAdminSalesData(prev => ({
              ...prev,
              [adminId]: totalSales
            }));
          }
        } catch (error) {
          console.error(`Error fetching sales data for admin ${adminId}:`, error);
        }
      }
    }
  };
  
  // Use the pendingAdmins state directly since we're now fetching only pending requests from the API
  const pendingAdminRequests = pendingAdmins;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow py-8">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl font-bold mb-8">Company Dashboard</h1>
          
          {/* Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="h-full transition-all hover:shadow-md">
              <Link to="/company/payments" className="block hover:no-underline">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${metrics.totalRevenue.toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">
                    Sum of all sales from all admins
                  </p>
                  <p className="text-xs text-blue-600 mt-2">View all payments →</p>
                </CardContent>
              </Link>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Orders</CardTitle>
                <ShoppingBag className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.totalOrders}</div>
                <p className="text-xs text-muted-foreground">
                  Total orders across all sellers
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Products</CardTitle>
                <LayersIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.totalProducts}</div>
                <p className="text-xs text-muted-foreground">
                  Total products listed
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics.activeUsers}</div>
                <p className="text-xs text-muted-foreground">
                  Total registered users in database
                </p>
              </CardContent>
            </Card>
          </div>
          
          <Tabs defaultValue="categories" className="space-y-4">
            <TabsList className="w-full">
              <TabsTrigger value="categories">Category Management</TabsTrigger>
              <TabsTrigger value="admins">Admin Approval Workflow</TabsTrigger>
              <TabsTrigger value="approved-admins">Approved Admins</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <Link to="/company/payments" className="ml-auto">
                <Button variant="outline" className="bg-joy-red hover:bg-joy-red/90 text-white">
                  <CreditCard className="mr-2 h-4 w-4" /> View All Payments
                </Button>
              </Link>
            </TabsList>
            
            {/* Category Management Tab */}
            <TabsContent value="categories" className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Categories</h2>
                <Dialog open={open} onOpenChange={setOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-joy-red hover:bg-joy-red/90">
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Category
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Add New Category</DialogTitle>
                      <DialogDescription>
                        Create a new category with an icon and banner image
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="name">Category Name</Label>
                        <Input
                          id="name"
                          name="name"
                          value={categoryFormData.name}
                          onChange={handleCategoryInputChange}
                          placeholder="e.g. Laptops"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="image">
                          Icon Image URL
                          <span className="text-sm text-muted-foreground ml-2">(Square format recommended)</span>
                        </Label>
                        <Input
                          id="image"
                          name="image"
                          value={categoryFormData.image}
                          onChange={handleCategoryInputChange}
                          placeholder="https://example.com/icon.jpg"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="bannerImage">
                          Banner Image URL
                          <span className="text-sm text-muted-foreground ml-2">(Wide format recommended)</span>
                        </Label>
                        <Input
                          id="bannerImage"
                          name="bannerImage"
                          value={categoryFormData.bannerImage}
                          onChange={handleCategoryInputChange}
                          placeholder="https://example.com/banner.jpg"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                      <Button className="bg-joy-red hover:bg-joy-red/90" onClick={handleAddCategory}>Add Category</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
              
              <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Edit Category</DialogTitle>
                    <DialogDescription>
                      Update category information and images
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="edit-name">Category Name</Label>
                      <Input
                        id="edit-name"
                        name="name"
                        value={categoryFormData.name}
                        onChange={handleCategoryInputChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="edit-image">
                        Icon Image URL
                        <span className="text-sm text-muted-foreground ml-2">(Square format recommended)</span>
                      </Label>
                      <Input
                        id="edit-image"
                        name="image"
                        value={categoryFormData.image}
                        onChange={handleCategoryInputChange}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="edit-banner-image">
                        Banner Image URL
                        <span className="text-sm text-muted-foreground ml-2">(Wide format recommended)</span>
                      </Label>
                      <Input
                        id="edit-banner-image"
                        name="bannerImage"
                        value={categoryFormData.bannerImage}
                        onChange={handleCategoryInputChange}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                    <Button className="bg-joy-red hover:bg-joy-red/90" onClick={handleUpdateCategory}>Update</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              
              <Card>
                <CardContent className="p-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Icon</TableHead>
                        <TableHead>Banner</TableHead>
                        <TableHead className="w-[100px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.map((category) => (
                        <TableRow key={category.id}>
                          <TableCell className="font-medium">{category.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <div className="w-10 h-10 overflow-hidden rounded">
                                <img src={category.image} alt={`${category.name} icon`} className="w-full h-full object-cover" />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 h-10 overflow-hidden rounded">
                                <img src={category.bannerImage} alt={`${category.name} banner`} className="w-full h-full object-cover" />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleEditClick(category)}
                                title="Edit category"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleDeleteCategory(category.id, category.name)}
                                title="Delete category"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Admin Approval Tab */}
            <TabsContent value="admins" className="space-y-4">
              <h2 className="text-xl font-semibold mb-4">Admin Approval Workflow</h2>
              
              {pendingAdminRequests.length === 0 ? (
                <Card>
                  <CardContent className="p-6">
                    <p className="text-center text-muted-foreground py-8">No pending admin requests</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {pendingAdminRequests.map(admin => (
                    <Card key={admin._id} className="overflow-hidden">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-center">
                          <CardTitle>{admin.name}</CardTitle>
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending</Badge>
                        </div>
                        <CardDescription>{admin.email}</CardDescription>
                      </CardHeader>
                      <CardContent className="pb-2">
                        <div className="space-y-2 mt-2">
                          <p className="text-sm"><strong>Description:</strong> {admin.companyInfo.description}</p>
                          <p className="text-sm"><strong>Address:</strong> {admin.companyInfo.address}</p>
                          <p className="text-sm"><strong>Phone:</strong> {admin.companyInfo.phone}</p>
                          <p className="text-sm"><strong>Website:</strong> {admin.companyInfo.website}</p>
                          <p className="text-sm"><strong>Applied:</strong> {new Date(admin.createdAt).toLocaleDateString()}</p>
                        </div>
                      </CardContent>
                      <div className="p-6 pt-0 flex justify-between">
                        <div className="space-x-2">
                          <Button 
                            variant="outline" 
                            className="bg-green-100 hover:bg-green-200 text-green-800 border-green-300"
                            onClick={() => approveAdmin(admin._id, true)}
                          >
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Approve as Best Seller
                          </Button>
                          <Button 
                            variant="outline"
                            className="bg-blue-100 hover:bg-blue-200 text-blue-800 border-blue-300"
                            onClick={() => approveAdmin(admin._id, false)}
                          >
                            <Store className="mr-2 h-4 w-4" />
                            Approve as New Seller
                          </Button>
                        </div>
                        <Button 
                          variant="outline" 
                          className="bg-red-100 hover:bg-red-200 text-red-800 border-red-300"
                          onClick={() => rejectAdmin(admin._id)}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
            
            {/* Approved Admins Tab */}
            <TabsContent value="approved-admins" className="space-y-4">
              <h2 className="text-xl font-semibold mb-4">Approved Admins</h2>
              
              {approvedAdmins.length === 0 ? (
                <Card>
                  <CardContent className="p-6">
                    <p className="text-center text-muted-foreground py-8">No approved admins in the system</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Admin Users</CardTitle>
                      <CardDescription>List of all approved admin users in the system</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {approvedAdmins.map((admin) => (
                            <React.Fragment key={admin._id}>
                              <TableRow>
                                <TableCell className="font-medium">{admin.name}</TableCell>
                                <TableCell>{admin.email}</TableCell>
                                <TableCell>{new Date(admin.createdAt).toLocaleDateString()}</TableCell>
                                <TableCell>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => toggleAdminDetails(admin._id)}
                                  >
                                    {expandedAdminId === admin._id ? 'Show Less' : 'See More'}
                                  </Button>
                                </TableCell>
                              </TableRow>
                              {expandedAdminId === admin._id && (
                                <TableRow className="bg-muted/50">
                                  <TableCell colSpan={4} className="p-4">
                                    <div className="space-y-3">
                                      <h4 className="font-semibold text-sm">Detailed Information</h4>
                                      <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                          <p><strong>User ID:</strong> {admin._id}</p>
                                          <p><strong>Full Name:</strong> {admin.name}</p>
                                          <p><strong>Email:</strong> {admin.email}</p>
                                          <p><strong>Role:</strong> Admin</p>
                                          <p><strong>Total Sales:</strong> ${adminSalesData[admin._id] ? adminSalesData[admin._id].toFixed(2) : '0.00'}</p>
                                        </div>
                                        <div>
                                          <p><strong>Account Created:</strong> {new Date(admin.createdAt).toLocaleString()}</p>
                                          <p><strong>Last Login:</strong> {admin.lastLogin ? new Date(admin.lastLogin).toLocaleString() : 'Never'}</p>
                                          <p><strong>Status:</strong> <span className="inline-block px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-medium">Active</span></p>
                                        </div>
                                      </div>
                                      
                                      {admin.profile && (
                                        <div className="mt-3">
                                          <h4 className="font-semibold text-sm mb-2">Profile Information</h4>
                                          <div className="grid grid-cols-2 gap-4 text-sm">
                                            {admin.profile.phone && (
                                              <p><strong>Phone:</strong> {admin.profile.phone}</p>
                                            )}
                                            {admin.profile.address && (
                                              <p><strong>Address:</strong> {admin.profile.address}</p>
                                            )}
                                            {admin.profile.company && (
                                              <p><strong>Company:</strong> {admin.profile.company}</p>
                                            )}
                                            {admin.profile.position && (
                                              <p><strong>Position:</strong> {admin.profile.position}</p>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                      
                                      <div className="flex justify-end space-x-2 mt-4">
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="bg-blue-100 hover:bg-blue-200 text-blue-800 border-blue-300"
                                        >
                                          Contact Admin
                                        </Button>
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="bg-red-100 hover:bg-red-200 text-red-800 border-red-300"
                                        >
                                          Revoke Access
                                        </Button>
                                      </div>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </React.Fragment>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>
            
            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-4">
              <h2 className="text-xl font-semibold mb-4">Analytics</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Products by Category</CardTitle>
                    <CardDescription>Distribution of products across categories</CardDescription>
                  </CardHeader>
                  <CardContent className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={productsByCategory}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        >
                          {productsByCategory.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Category Performance</CardTitle>
                    <CardDescription>Products per category</CardDescription>
                  </CardHeader>
                  <CardContent className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={productsByCategory}
                        margin={{
                          top: 5,
                          right: 30,
                          left: 20,
                          bottom: 5,
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="value" fill="#8884d8" name="Products" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CompanyDashboard; 