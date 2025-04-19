import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

type FormValues = z.infer<typeof formSchema>;

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (data: FormValues) => {
    console.log("Login form data:", data);
    
    try {
      // Store login state and admin status in localStorage
      localStorage.setItem("isLoggedIn", "true");
      
      // Store user email
      localStorage.setItem("userEmail", data.email);
      
      // Check if this is an admin email (for demo purposes)
      const isAdmin = data.email.includes("admin") || data.email === "test@example.com";
      localStorage.setItem("isAdmin", isAdmin ? "true" : "false");
      
      // Set user name based on email (for demo purposes)
      const userName = data.email.split('@')[0];
      // Capitalize first letter of the username
      const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
      localStorage.setItem("userName", formattedName);
      
      // Check if productsData exists, if not initialize with empty array
      if (!localStorage.getItem("productsData")) {
        localStorage.setItem("productsData", JSON.stringify([]));
        console.log("Initialized empty productsData in localStorage");
      }
      
      // Check if products exists, if not initialize with empty object
      if (!localStorage.getItem("products")) {
        localStorage.setItem("products", JSON.stringify({}));
        console.log("Initialized empty products in localStorage");
      }
      
      toast({
        title: "Success!",
        description: "You have been logged in successfully.",
      });
      
      console.log("Login successful, isAdmin:", isAdmin);
      
      // Redirect admin users to admin dashboard, others to homepage
      if (isAdmin) {
        setTimeout(() => navigate("/admin"), 500);
      } else {
        setTimeout(() => navigate("/"), 500);
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Error",
        description: "There was a problem logging in. Please try again.",
        variant: "destructive"
      });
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
