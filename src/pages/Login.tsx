import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, Eye, EyeOff, Mail, Phone } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Email login form schema
const emailFormSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

// Phone login form schema
const phoneFormSchema = z.object({
  phoneNumber: z.string().min(10, { message: "Please enter a valid phone number" }),
});

type EmailFormValues = z.infer<typeof emailFormSchema>;
type PhoneFormValues = z.infer<typeof phoneFormSchema>;

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { login, loginWithPhone, sendPhoneOTP, checkAdminRequestStatus } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState("email");
  
  // OTP related states
  const [otpSent, setOtpSent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otp, setOtp] = useState('');
  const [userId, setUserId] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  
  // Get the redirect path from location state or default to home
  const from = (location.state as any)?.from?.pathname || "/";
  
  // Email login form
  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });
  
  // Phone login form
  const phoneForm = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: {
      phoneNumber: "",
    },
  });

  // Enable company owner login checks in the form
  useEffect(() => {
    // Initialize company owner login functionality
    enableCompanyOwnerLogin();
  }, []);

  const onEmailSubmit = async (data: EmailFormValues) => {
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
  
  // Handler for sending OTP
  const handleSendOTP = async () => {
    const phoneNumberValue = phoneForm.getValues('phoneNumber');
    if (!phoneNumberValue || phoneNumberValue.length < 10) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number",
        variant: "destructive",
      });
      return;
    }

    try {
      setSendingOtp(true);
      const { userId } = await sendPhoneOTP(phoneNumberValue);
      setUserId(userId);
      setOtpSent(true);
      
      toast({
        title: "OTP Sent",
        description: `A verification code has been sent to ${phoneNumberValue}`,
      });
    } catch (error: any) {
      console.error("Send OTP error:", error);
      toast({
        title: "Failed to Send OTP",
        description: error.response?.data?.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSendingOtp(false);
    }
  };
  
  // Handler for OTP login
  const handleOTPLogin = async () => {
    if (!otp || otp.length !== 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter a valid 6-digit OTP",
        variant: "destructive",
      });
      return;
    }

    try {
      setVerifying(true);
      await loginWithPhone(userId, otp);
      
      toast({
        title: "Login Successful",
        description: "You have been logged in successfully",
      });
      
      // Get user role information
      const userInfo = localStorage.getItem('userInfo');
      let isAdmin = false;
      let isCompany = false;
      
      if (userInfo) {
        const userData = JSON.parse(userInfo);
        isAdmin = userData.isAdmin;
        isCompany = userData.isCompany;
      }
      
      // Redirect based on user role
      if (isAdmin && isCompany) {
        navigate("/company");
      } else if (isCompany) {
        navigate("/admin");
      } else {
        navigate("/");
      }
      
    } catch (error: any) {
      console.error("OTP login error:", error);
      toast({
        title: "Verification Failed",
        description: error.response?.data?.message || "Invalid or expired OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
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
            
            <Tabs defaultValue="email" value={loginMethod} onValueChange={setLoginMethod} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <span>Email</span>
                </TabsTrigger>
                <TabsTrigger value="phone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  <span>Phone</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="email">
                <Form {...emailForm}>
                  <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-6">
                    <FormField
                      control={emailForm.control}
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
                      control={emailForm.control}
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
                      disabled={emailForm.formState.isSubmitting}
                    >
                      {emailForm.formState.isSubmitting ? "Logging in..." : "Login"}
                    </Button>
                  </form>
                </Form>
              </TabsContent>
              
              <TabsContent value="phone">
                <Form {...phoneForm}>
                  <div className="space-y-6">
                    <FormField
                      control={phoneForm.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <div className="flex space-x-2">
                            <FormControl>
                              <Input 
                                placeholder="Enter your phone number"
                                type="tel"
                                disabled={otpSent}
                                {...field} 
                              />
                            </FormControl>
                            <Button 
                              type="button" 
                              variant="outline"
                              onClick={handleSendOTP}
                              disabled={sendingOtp || (otpSent && !verifying)}
                              className="whitespace-nowrap"
                            >
                              {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {otpSent && (
                      <div className="space-y-2">
                        <FormLabel>Enter OTP</FormLabel>
                        <div className="flex space-x-2">
                          <Input 
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            placeholder="Enter 6-digit OTP"
                            maxLength={6}
                          />
                          <Button 
                            type="button" 
                            variant="outline"
                            onClick={handleOTPLogin}
                            disabled={verifying}
                          >
                            {verifying ? "Verifying..." : "Verify"}
                          </Button>
                        </div>
                        <div className="text-xs text-gray-500">
                          A 6-digit OTP has been sent to your phone number
                        </div>
                      </div>
                    )}
                    
                    {!otpSent && (
                      <Button 
                        type="button" 
                        className="w-full bg-joy-red hover:bg-joy-red/90"
                        onClick={handleSendOTP}
                        disabled={sendingOtp || phoneForm.formState.isSubmitting}
                      >
                        {sendingOtp ? "Sending OTP..." : "Continue with OTP"}
                      </Button>
                    )}
                  </div>
                </Form>
              </TabsContent>
            </Tabs>
            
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
