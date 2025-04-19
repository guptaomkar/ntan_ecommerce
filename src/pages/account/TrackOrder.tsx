import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Truck, ArrowLeft, Package } from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";

const TrackOrder = () => {
  const navigate = useNavigate();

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
        
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Truck className="mr-2 h-5 w-5" />
              Track Your Order
            </CardTitle>
            <CardDescription>
              Enter your order ID to track your shipment
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-3">
                  <Input placeholder="Enter Order ID (e.g., JR-12345)" />
                </div>
                <Button className="bg-joy-red hover:bg-joy-red/90">
                  Track Order
                </Button>
              </div>

              <div className="pt-6 flex flex-col items-center justify-center text-center">
                <div className="rounded-full bg-gray-100 p-4 mb-4">
                  <Package className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium mb-2">No order information</h3>
                <p className="text-gray-500 max-w-md">
                  Enter your order ID above to track your shipment. You can find your order ID in your order confirmation email.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </>
  );
};

export default TrackOrder; 