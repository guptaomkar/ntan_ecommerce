  import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ArrowLeft, Edit2, Save, Check } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from "sonner";
import axios from "axios";

// Update schema to include admin fields
const profileSchema = z.object({
  fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }),
  gender: z.enum(["male", "female", "other"], {
    required_error: "Please select your gender.",
  }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  mobile: z.string().min(10, { message: "Mobile number must be at least 10 digits." }),
  // Admin specific fields
  firstName: z.string().min(2, { message: "First name must be at least 2 characters." }).optional(),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters." }).optional(),
  isEmailVerified: z.boolean().optional(),
  businessName: z.string().min(2, { message: "Business name must be at least 2 characters." }).optional(),
  gstNumber: z.string().optional(),
  businessType: z.string().optional(),
  panCardNumber: z.string().optional(),
  address: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const ProfileInfo = () => {
  const navigate = useNavigate();
  const { isAdminUser, user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState<ProfileFormValues | null>(null);
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      gender: "male",
      email: "",
      mobile: "",
      firstName: "",
      lastName: "",
      isEmailVerified: false,
      businessName: "",
      gstNumber: "",
      businessType: "",
      panCardNumber: "",
      address: "",
    },
  });

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }

    // Get user email from the auth context
    const userEmail = user?.email || '';
    const userName = user?.name || '';

    // Load existing profile data from localStorage
    const existingProfile = localStorage.getItem('userProfile');
    
    if (existingProfile) {
      const parsedProfile = JSON.parse(existingProfile);
      // Ensure we're using the actual email from the authenticated user
      parsedProfile.email = userEmail;
      setProfileData(parsedProfile);
      form.reset(parsedProfile);
    } else {
      // Set default values if no profile exists
      form.reset({
        fullName: userName,
        gender: "male",
        email: userEmail,
        mobile: "",
        firstName: "",
        lastName: "",
        isEmailVerified: false,
        businessName: "",
        gstNumber: "",
        businessType: "",
        panCardNumber: "",
        address: "",
      });
    }
  }, [navigate, isLoggedIn, form, user]);

  const onSubmit = async (data: ProfileFormValues) => {
    try {
      // Get the user token from localStorage
      const userInfo = localStorage.getItem('userInfo');
      let token = '';
      if (userInfo) {
        const parsedUserInfo = JSON.parse(userInfo);
        token = parsedUserInfo.accessToken || '';
      }

      // Prepare the data for API call
      const profileUpdateData = {
        name: data.fullName,
        email: data.email,
        profile: {
          gender: data.gender,
          mobile: data.mobile,
          firstName: data.firstName,
          lastName: data.lastName,
          businessName: data.businessName,
          gstNumber: data.gstNumber,
          businessType: data.businessType,
          panCardNumber: data.panCardNumber,
          address: data.address
        }
      };

      // Call the API to update profile in database
      const response = await axios.put('/api/users/profile', profileUpdateData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      // Also save to localStorage for backward compatibility
      localStorage.setItem('userProfile', JSON.stringify(data));
      setProfileData(data);
      setIsEditing(false);
      
      // Show success message
      toast.success("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile. Please try again.");
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (profileData) {
      form.reset(profileData);
    }
    setIsEditing(false);
  };

  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }

  const isAdmin = isAdminUser();

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate(isAdmin ? "/admin" : "/account")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to {isAdmin ? "Admin Dashboard" : "Account"}
        </Button>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{isAdmin ? "Admin Profile Information" : "Profile Information"}</CardTitle>
            {!isEditing && profileData && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleEdit}
              >
                <Edit2 className="mr-2 h-4 w-4" />
                Edit
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {isEditing ? (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {isAdmin && (
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your first name" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your last name" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                  
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your full name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Gender</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-row space-x-4"
                          >
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="male" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Male
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="female" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Female
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="other" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Other
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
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
                          <Input type="email" placeholder="Enter your email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {isAdmin && (
                    <FormField
                      control={form.control}
                      name="isEmailVerified"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <input
                              type="checkbox"
                              className="h-4 w-4 mt-1"
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              Email Verified
                            </FormLabel>
                          </div>
                        </FormItem>
                      )}
                    />
                  )}
                  
                  <FormField
                    control={form.control}
                    name="mobile"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mobile Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your mobile number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {isAdmin && (
                    <>
                      <FormField
                        control={form.control}
                        name="businessName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Business Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your business name" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="gstNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>GST Number</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your GST number" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="businessType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Type of Business</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your business type" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="panCardNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>PAN Card Number</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your PAN card number" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter your address" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                  
                  <div className="flex justify-end space-x-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleCancel}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      className="bg-joy-red hover:bg-joy-red/90"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </form>
              </Form>
            ) : (
              <div className="space-y-4">
                {profileData ? (
                  <div className="space-y-6">
                    {isAdmin && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm text-gray-500">First Name</Label>
                          <div className="font-medium mt-1">{profileData.firstName || 'Not provided'}</div>
                        </div>
                        <div>
                          <Label className="text-sm text-gray-500">Last Name</Label>
                          <div className="font-medium mt-1">{profileData.lastName || 'Not provided'}</div>
                        </div>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm text-gray-500">Full Name</Label>
                        <div className="font-medium mt-1">{profileData.fullName}</div>
                      </div>
                      <div>
                        <Label className="text-sm text-gray-500">Gender</Label>
                        <div className="font-medium mt-1">
                          {profileData.gender === 'male' ? 'Male' :
                           profileData.gender === 'female' ? 'Female' : 'Other'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm text-gray-500">Email</Label>
                        <div className="font-medium mt-1">
                          {profileData.email}
                          {isAdmin && profileData.isEmailVerified && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                              Verified
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm text-gray-500">Mobile Number</Label>
                        <div className="font-medium mt-1">{profileData.mobile || 'Not provided'}</div>
                      </div>
                    </div>
                    
                    {isAdmin && (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm text-gray-500">Business Name</Label>
                            <div className="font-medium mt-1">{profileData.businessName || 'Not provided'}</div>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">GST Number</Label>
                            <div className="font-medium mt-1">{profileData.gstNumber || 'Not provided'}</div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm text-gray-500">Type of Business</Label>
                            <div className="font-medium mt-1">{profileData.businessType || 'Not provided'}</div>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">PAN Card Number</Label>
                            <div className="font-medium mt-1">{profileData.panCardNumber || 'Not provided'}</div>
                          </div>
                        </div>
                        
                        <div>
                          <Label className="text-sm text-gray-500">Address</Label>
                          <div className="font-medium mt-1">{profileData.address || 'Not provided'}</div>
                        </div>
                      </>
                    )}
                    
                    <div className="pt-4 flex items-center text-green-600">
                      <Check className="h-4 w-4 mr-2" />
                      <span className="text-sm">Your profile is complete!</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">Your profile information is not complete.</p>
                    <Button 
                      onClick={handleEdit}
                      className="bg-joy-red hover:bg-joy-red/90"
                    >
                      Complete Profile
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </>
  );
};

export default ProfileInfo; 