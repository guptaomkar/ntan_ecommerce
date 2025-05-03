import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowLeft, Edit2, Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { panCardAPI } from "@/lib/api/apiService";

// PAN Card schema for form validation
const panCardSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  panNumber: z
    .string()
    .min(10, "PAN number must be exactly 10 characters")
    .max(10, "PAN number must be exactly 10 characters")
    .regex(
      /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
      "PAN number must be in format ABCDE1234F (5 uppercase letters, 4 digits, 1 uppercase letter)"
    ),
});

type PanCardFormValues = z.infer<typeof panCardSchema>;

interface PanCard extends PanCardFormValues {
  _id?: string;
  isVerified?: boolean;
}

const PanCard = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [panData, setPanData] = useState<PanCard | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const form = useForm<PanCardFormValues>({
    resolver: zodResolver(panCardSchema),
    defaultValues: {
      fullName: "",
      panNumber: "",
    },
  });

  // Check if user is logged in and load PAN data
  useEffect(() => {
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    if (!loginStatus) {
      toast.error("Please login to access your PAN information");
      navigate("/login");
      return;
    }
    
    setIsLoggedIn(loginStatus);
    
    // Load saved PAN data from API
    const fetchPanCard = async () => {
      setIsLoading(true);
      try {
        const response = await panCardAPI.getPanCard();
        setPanData(response.data);
        
        // Set form values
        form.reset({
          fullName: response.data.fullName || "",
          panNumber: response.data.panNumber || "",
        });
      } catch (error) {
        // If error is 404, the user hasn't added PAN card info yet - that's ok
        if (error.response && error.response.status !== 404) {
          console.error("Failed to fetch PAN data:", error);
          toast.error("Failed to load PAN information");
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchPanCard();
  }, [navigate, form]);

  const onSubmit = async (data: PanCardFormValues) => {
    try {
      const response = await panCardAPI.createOrUpdatePanCard(data);
      
      // Update state with response data
      setPanData(response.data);
      setIsEditing(false);
      
      toast.success("PAN card information saved successfully");
    } catch (error) {
      console.error("Error saving PAN data:", error);
      toast.error("Failed to save PAN information");
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    // Reset form to current PAN data
    if (panData) {
      form.reset(panData);
    }
    setIsEditing(false);
  };

  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate("/account")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Account
        </Button>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>PAN Card Information</CardTitle>
            {!isEditing && panData && (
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
            {isLoading ? (
              <div className="flex justify-center py-8">
                <p>Loading PAN card details...</p>
              </div>
            ) : isEditing || !panData ? (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name (as on PAN)</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter full name as on PAN card" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="panNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>PAN Card Number</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="ABCDE1234F" 
                            {...field} 
                            onChange={(e) => {
                              // Auto capitalize input
                              field.onChange(e.target.value.toUpperCase());
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-4">
                    {isEditing && (
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={handleCancel}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button 
                      type="submit" 
                      className="bg-joy-red hover:bg-joy-red/90"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save PAN Details
                    </Button>
                  </div>
                </form>
              </Form>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-gray-500">Full Name (as on PAN)</Label>
                    <div className="font-medium mt-1">{panData.fullName}</div>
                  </div>
                  <div>
                    <Label className="text-sm text-gray-500">PAN Card Number</Label>
                    <div className="font-medium mt-1">{panData.panNumber}</div>
                  </div>
                </div>
                
                <div className="pt-4 flex items-center text-green-600">
                  <Check className="h-4 w-4 mr-2" />
                  <span className="text-sm">
                    {panData.isVerified 
                      ? "Your PAN details are verified" 
                      : "Your PAN details are complete"}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </>
  );
};

export default PanCard; 