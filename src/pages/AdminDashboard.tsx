import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChartPie, Users, Package, ShoppingCart, BarChart, Calendar, Search, PackagePlus } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCategories } from "@/contexts/CategoryContext";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart as RechartsBarChart,
  Line,
  LineChart,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

const salesData = [
  { month: "Jan", revenue: 4000 },
  { month: "Feb", revenue: 3000 },
  { month: "Mar", revenue: 5000 },
  { month: "Apr", revenue: 4500 },
  { month: "May", revenue: 6000 },
  { month: "Jun", revenue: 5500 },
  { month: "Jul", revenue: 7000 },
  { month: "Aug", revenue: 8000 },
  { month: "Sep", revenue: 7500 },
  { month: "Oct", revenue: 9000 },
  { month: "Nov", revenue: 10000 },
  { month: "Dec", revenue: 12000 },
];

const categorySalesData = [
  { name: "Electronics", value: 400 },
  { name: "Clothing", value: 300 },
  { name: "Home", value: 200 },
  { name: "Sports", value: 150 },
  { name: "Beauty", value: 100 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const recentOrders = [
  { id: "#ORD-001", customer: "John Doe", product: "Smartphone X", date: "2023-04-10", amount: "$999" },
  { id: "#ORD-002", customer: "Jane Smith", product: "Wireless Earbuds", date: "2023-04-09", amount: "$129" },
  { id: "#ORD-003", customer: "Mike Johnson", product: "Laptop Pro", date: "2023-04-08", amount: "$1599" },
  { id: "#ORD-004", customer: "Sarah Brown", product: "Smart Watch", date: "2023-04-07", amount: "$299" },
  { id: "#ORD-005", customer: "Alex Wilson", product: "Tablet Ultra", date: "2023-04-06", amount: "$499" },
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [timeframe, setTimeframe] = useState("yearly");
  const [searchTerm, setSearchTerm] = useState("");
  const { categories } = useCategories();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [products, setProducts] = useState<any>({});
  
  useEffect(() => {
    try {
      const loginStatus = localStorage.getItem("isLoggedIn") === "true";
      const adminStatus = localStorage.getItem("isAdmin") === "true";
      
      console.log("Admin Dashboard - Login status:", loginStatus, "Admin status:", adminStatus);
      
      setIsLoggedIn(loginStatus);
      setIsAdmin(adminStatus);
      
      if (!loginStatus || !adminStatus) {
        console.log("Redirecting to login - not logged in or not admin");
        navigate("/login");
      }
    } catch (error) {
      console.error("Error checking login status:", error);
      navigate("/login");
    }
  }, [navigate]);
  
  useEffect(() => {
    try {
      // Get admin-added products from localStorage
      const productsDataString = localStorage.getItem("productsData");
      console.log("Admin Dashboard - Fetching products data:", productsDataString);
      
      if (productsDataString) {
        try {
          const adminProducts = JSON.parse(productsDataString);
          
          if (!Array.isArray(adminProducts)) {
            console.error("Admin products data is not an array");
            setProducts({});
            return;
          }
          
          console.log("Admin Dashboard - Found", adminProducts.length, "products");
          
          // Organize products by category
          const productsByCategory: Record<string, any[]> = {};
          
          adminProducts.forEach((product: any) => {
            if (product && product.category) {
              if (!productsByCategory[product.category]) {
                productsByCategory[product.category] = [];
              }
              productsByCategory[product.category].push(product);
            }
          });
          
          setProducts(productsByCategory);
          // Also store in the "products" key for backwards compatibility
          localStorage.setItem("products", JSON.stringify(productsByCategory));
        } catch (error) {
          console.error("Error parsing admin products:", error);
          setProducts({});
        }
      } else {
        console.log("No admin-added products found, initializing empty products");
        // Initialize empty products data if it doesn't exist
        localStorage.setItem("productsData", JSON.stringify([]));
        setProducts({});
      }
    } catch (error) {
      console.error("Error in products useEffect:", error);
      setProducts({});
    }
  }, []);
  
  const metrics = {
    totalSales: "$78,650",
    totalOrders: 1254,
    totalProducts: Object.values(products).flat().length,
    totalUsers: 3720
  };

  const getAllProducts = () => {
    const allProducts = [];
    for (const categoryKey in products) {
      if (products[categoryKey] && Array.isArray(products[categoryKey])) {
        allProducts.push(...products[categoryKey]);
      }
    }
    return allProducts;
  };

  const categorySalesData = useMemo(() => {
    const result = [];
    
    for (const categoryKey in products) {
      if (products[categoryKey] && Array.isArray(products[categoryKey])) {
        result.push({
          name: categoryKey,
          value: products[categoryKey].length,
        });
      }
    }
    
    return result.sort((a, b) => b.value - a.value);
  }, [products]);

  const filteredProducts = searchTerm 
    ? getAllProducts().filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()))
    : [];
  
  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 w-full"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              
              {searchTerm && (
                <div className="absolute z-10 mt-1 w-full bg-white rounded-md shadow-lg max-h-60 overflow-auto border border-gray-200">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map(product => (
                      <div key={product.id} className="p-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2">
                        <img 
                          src={product.image} 
                          alt={product.name} 
                          className="w-8 h-8 object-cover rounded-sm"
                        />
                        <div>
                          <p className="text-sm font-medium">{product.name}</p>
                          <p className="text-xs text-gray-500">${product.price}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-2 text-gray-500 text-sm">No products found</div>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button asChild variant="default" className="bg-joy-red hover:bg-joy-red/90 whitespace-nowrap">
                <Link to="/admin/products" className="flex items-center gap-2">
                  <Package size={18} />
                  View All Products
                </Link>
              </Button>
              <Button asChild variant="default" className="bg-joy-red hover:bg-joy-red/90 whitespace-nowrap">
                <Link to="/admin/categories" className="flex items-center gap-2">
                  <Package size={18} />
                  Manage Categories
                </Link>
              </Button>
              <Button asChild variant="outline" className="whitespace-nowrap border-joy-red text-joy-red hover:bg-joy-red/10">
                <Link to="/admin/add-product" className="flex items-center gap-2">
                  <PackagePlus size={18} />
                  Add Product
                </Link>
              </Button>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <BarChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalSales}</div>
              <p className="text-xs text-muted-foreground">+18% from last month</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalOrders}</div>
              <p className="text-xs text-muted-foreground">+7% from last month</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalProducts}</div>
              <p className="text-xs text-muted-foreground">+12 new this month</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalUsers}</div>
              <p className="text-xs text-muted-foreground">+124 new registrations</p>
            </CardContent>
          </Card>
        </div>
        
        <Tabs defaultValue="overview" className="mb-8">
          <TabsList className="mb-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="products">Product List</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="col-span-1 lg:col-span-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Revenue Overview</CardTitle>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant={timeframe === "monthly" ? "default" : "outline"} 
                        size="sm"
                        onClick={() => setTimeframe("monthly")}
                      >
                        Monthly
                      </Button>
                      <Button 
                        variant={timeframe === "yearly" ? "default" : "outline"} 
                        size="sm"
                        onClick={() => setTimeframe("yearly")}
                      >
                        Yearly
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="h-[300px]">
                    <ChartContainer config={{
                      revenue: { label: "Revenue", color: "#f74b46" }
                    }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={salesData}
                          margin={{
                            top: 5,
                            right: 30,
                            left: 20,
                            bottom: 5,
                          }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            cursor={false}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="revenue"
                            name="Revenue"
                            stroke="var(--color-revenue)"
                            activeDot={{ r: 8 }}
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Products by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  {categorySalesData.length > 0 ? (
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categorySalesData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label={({name, percent}) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          >
                            {categorySalesData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => `${value} products`} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center">
                      <p className="text-gray-500">No categories with products to display</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentOrders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium">{order.id}</TableCell>
                          <TableCell>{order.customer}</TableCell>
                          <TableCell>{order.product}</TableCell>
                          <TableCell>{order.date}</TableCell>
                          <TableCell className="text-right">{order.amount}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="products" className="space-y-8">
            {Object.entries(products).map(([categoryKey, categoryProducts]: [string, any[]]) => (
              <Card key={categoryKey} className="overflow-hidden">
                <CardHeader className="bg-gray-50 flex flex-row items-center justify-between">
                  <CardTitle className="capitalize">{categoryKey}</CardTitle>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="border-joy-red text-joy-red hover:bg-joy-red/10"
                    onClick={() => navigate("/admin/add-product")}
                  >
                    <PackagePlus size={16} className="mr-2" />
                    Add to {categoryKey}
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Image</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Rating</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categoryProducts && Array.isArray(categoryProducts) ? (
                        categoryProducts.map((product) => (
                          <TableRow key={product.id}>
                            <TableCell>
                              <img 
                                src={product.image} 
                                alt={product.name} 
                                className="w-12 h-12 object-cover rounded-md"
                              />
                            </TableCell>
                            <TableCell className="font-medium">{product.name}</TableCell>
                            <TableCell>
                              ${product.price.toFixed(2)}
                              {product.originalPrice && (
                                <span className="ml-2 line-through text-gray-400 text-xs">
                                  ${product.originalPrice.toFixed(2)}
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {product.isNew && (
                                <span className="bg-blue-100 text-blue-600 text-xs font-medium px-2 py-0.5 rounded-full mr-1">
                                  New
                                </span>
                              )}
                              {product.isSale && (
                                <span className="bg-red-100 text-red-600 text-xs font-medium px-2 py-0.5 rounded-full">
                                  Sale
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {"★".repeat(product.rating)}{"☆".repeat(5 - product.rating)}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-4">No products in this category</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </>
  );
};

export default AdminDashboard;
