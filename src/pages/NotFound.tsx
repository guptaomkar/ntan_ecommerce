import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const { isLoggedIn, isAdminUser } = useAuth();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  const isAdmin = isLoggedIn && isAdminUser();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center p-8 bg-white rounded-lg shadow-md max-w-md">
        <h1 className="text-5xl font-bold mb-4 text-joy-red">404</h1>
        
        {isAdmin ? (
          <>
            <div className="flex justify-center mb-4">
              <ShieldAlert className="h-12 w-12 text-yellow-500" />
            </div>
            <p className="text-xl font-medium mb-2">Access Restricted</p>
            <p className="text-gray-600 mb-6">
              As an admin user, you don't have access to this user area. Please use the admin dashboard instead.
            </p>
            <Button asChild className="bg-joy-red hover:bg-joy-red/90">
              <Link to="/admin">Go to Admin Dashboard</Link>
            </Button>
          </>
        ) : (
          <>
            <p className="text-xl font-medium mb-2">Oops! Page not found</p>
            <p className="text-gray-600 mb-6">
              The page you're looking for doesn't exist or has been moved.
            </p>
            <Button asChild className="bg-joy-red hover:bg-joy-red/90">
              <Link to="/">Return to Home</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default NotFound;
