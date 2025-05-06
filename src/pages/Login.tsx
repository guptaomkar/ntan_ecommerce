import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, Eye, EyeOff } from "lucide-react";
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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { enableCompanyOwnerLogin, isCompanyOwnerCredentials, storeCompanyOwnerSession } from '../utils/companyOwnerAccess';

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

type FormValues = z.infer<typeof formSchema>;

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { login, checkAdminRequestStatus } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  
  // Get the redirect path from location state or default to home
  const from = (location.state as any)?.from?.pathname || "/";
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Enable company owner login checks in the form
  useEffect(() => {
    // Initialize company owner login functionality
    enableCompanyOwnerLogin();
  }, []);

  const onSubmit = async (data: FormValues) => {
    console.log("Login form data:", data);
    
    try {
      // Check for company owner credentials first
      if (isCompanyOwnerCredentials(data.email, data.password)) {
        // Store hardcoded company owner session
        storeCompanyOwnerSession();
        
        // Show success toast
        toast({
          title: "Login Successful",
          description: "Welcome back, Company Owner!",
          variant: "success",
        });
        
        // Navigate to company dashboard
        navigate("/company");
        return;
      }
      
      // Continue with normal login flow using the auth context
      await login(data.email, data.password);
      
      // Initialize localStorage data if needed
      if (!localStorage.getItem("productsData")) {
        localStorage.setItem("productsData", JSON.stringify([]));
        console.log("Initialized empty productsData in localStorage");
      }
      
      if (!localStorage.getItem("products")) {
        localStorage.setItem("products", JSON.stringify({}));
        console.log("Initialized empty products in localStorage");
      }
      
      toast({
        title: "Success!",
        description: "You have been logged in successfully.",
      });
      
      // Check if user has pending admin request
      const hasPendingRequest = await checkAdminRequestStatus();
      
      if (hasPendingRequest) {
        // Redirect to admin pending page if there's a pending request
        navigate("/admin-pending");
        return;
      }
      
      // Get user role information
      const userInfo = localStorage.getItem('userInfo');
      let isAdmin = false;
      let isCompany = false;
      
      if (userInfo) {
        const userData = JSON.parse(userInfo);
        isAdmin = userData.isAdmin;
        isCompany = userData.isCompany;
      }
      
      // Check for company owner email (both isAdmin=true and isCompany=true)
      const userEmail = localStorage.getItem('userEmail');
      const isCompanyOwner = userEmail === 'owner@company.com' || (isAdmin && isCompany);
      
      // Check for admin user (isCompany=true but isAdmin=false)
      const isAdminUser = isCompany && !isAdmin;
      
      // Redirect based on role
      if (isCompanyOwner) {
        // Company owner goes to company dashboard
        navigate("/company");
      } else if (isAdminUser) {
        // Admin users go to admin dashboard
        navigate("/admin");
      } else {
        // Regular users go to home page
        navigate("/");
      }
    } catch (error: any) {
      console.error("Login error:", error);
      
      // Check if error message indicates user doesn't exist
      if (error?.response?.data?.message === 'User not found' || 
          error?.message === 'User not found' ||
          error?.response?.status === 404) {
        toast({
          title: "User Not Found",
          description: "You must be registered before logging in.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Login Failed",
          description: "Invalid email or password. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-md mx-auto bg-white rounded-lg overflow-hidden shadow-lg">
          <div className="px-6 py-8">
            <div className="flex justify-center mb-8">
              <div className="bg-joy-red/10 rounded-full p-3">
                <LogIn className="h-8 w-8 text-joy-red" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-center mb-6">Login to your account</h2>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your email"
                          type="email"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            placeholder="Enter your password"
                            type={showPassword ? "text" : "password"}
                            {...field} 
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="text-right">
                  <Link to="/forgot-password" className="text-sm text-joy-red hover:underline">
                    Forgot password?
                  </Link>
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-joy-red hover:bg-joy-red/90"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? "Logging in..." : "Login"}
                </Button>
              </form>
            </Form>
            
            <p className="text-center mt-6">
              Don't have an account?{" "}
              <Link to="/signup" className="text-joy-red hover:underline">
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default Login;
