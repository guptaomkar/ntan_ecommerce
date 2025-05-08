import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus, Eye, EyeOff, Send } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import axios from 'axios';

// Create an axios instance for API calls
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// User API services
const userAPI = {
  // Send OTP for phone verification during registration
  sendRegistrationOTP: (phoneNumber) => 
    api.post('/users/send-registration-otp', { phoneNumber }),
    
  // Verify OTP during registration  
  verifyRegistrationOTP: (tempUserId, otp) =>
    api.post('/users/verify-registration-otp', { tempUserId, otp }),
  
  // User registration
  register: (name, email, password, tempUserId) => 
    api.post('/users', { name, email, password, tempUserId }),
};

const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  phoneNumber: z.string().min(10, { message: "Please enter a valid phone number" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string(),
  terms: z.boolean().refine(val => val === true, {
    message: "You must accept the terms and conditions",
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type FormValues = z.infer<typeof formSchema>;

const Signup = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // OTP related states
  const [otpSent, setOtpSent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otp, setOtp] = useState('');
  const [tempUserId, setTempUserId] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  // Handler for sending OTP
  const handleSendOTP = async () => {
    const phoneNumberValue = form.getValues('phoneNumber');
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
      const response = await userAPI.sendRegistrationOTP(phoneNumberValue);
      setTempUserId(response.data.tempUserId);
      setPhoneNumber(phoneNumberValue);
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

  // Handler for verifying OTP
  const handleVerifyOTP = async () => {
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
      const response = await userAPI.verifyRegistrationOTP(tempUserId, otp);
      
      if (response.data.verified) {
        setPhoneVerified(true);
        toast({
          title: "Phone Verified",
          description: "Your phone number has been verified successfully",
        });
      }
    } catch (error: any) {
      console.error("Verify OTP error:", error);
      toast({
        title: "Verification Failed",
        description: error.response?.data?.message || "Invalid or expired OTP. Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  };

  const onSubmit = async (data: FormValues) => {
    // Check if phone is verified
    if (!phoneVerified) {
      toast({
        title: "Phone Verification Required",
        description: "Please verify your phone number to continue",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Register user with the verified phone
      const response = await userAPI.register(data.name, data.email, data.password, tempUserId);
      
      // Store user information in localStorage for UI purposes
      localStorage.setItem("userName", data.name);
      localStorage.setItem("userEmail", data.email);
      
      toast({
        title: "Account created!",
        description: "Your account has been created successfully.",
      });
      
      // Navigate to login after a short delay
      setTimeout(() => navigate("/login"), 1000);
    } catch (error: any) {
      console.error("Signup error:", error);
      toast({
        title: "Registration Failed",
        description: error.response?.data?.message || "Something went wrong. Please try again.",
        variant: "destructive",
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
                <UserPlus className="h-8 w-8 text-joy-red" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-center mb-6">Create your account</h2>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your full name"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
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
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <div className="flex space-x-2">
                        <FormControl>
                          <Input 
                            placeholder="Enter your phone number"
                            type="tel"
                            disabled={phoneVerified || otpSent}
                            {...field} 
                          />
                        </FormControl>
                        {!phoneVerified && (
                          <Button 
                            type="button" 
                            variant="outline"
                            onClick={handleSendOTP}
                            disabled={sendingOtp || otpSent}
                            className="whitespace-nowrap"
                          >
                            {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                          </Button>
                        )}
                      </div>
                      {phoneVerified && (
                        <div className="text-sm text-green-600 mt-1">
                          ✓ Phone number verified
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {otpSent && !phoneVerified && (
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
                        onClick={handleVerifyOTP}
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
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            placeholder="Create a password"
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
                
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            placeholder="Confirm your password"
                            type={showConfirmPassword ? "text" : "password"}
                            {...field} 
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="terms"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox 
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-sm">
                          I agree to the{" "}
                          <Link 
                            to="/terms"
                            className="text-joy-red hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            terms and conditions
                          </Link>
                        </FormLabel>
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
                
                <Button 
                  type="submit" 
                  className="w-full bg-joy-red hover:bg-joy-red/90"
                  disabled={form.formState.isSubmitting || !phoneVerified}
                >
                  {form.formState.isSubmitting ? "Creating account..." : "Sign Up"}
                </Button>
              </form>
            </Form>
            
            <p className="text-center mt-6">
              Already have an account?{" "}
              <Link to="/login" className="text-joy-red hover:underline">
                Login
              </Link>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default Signup;
