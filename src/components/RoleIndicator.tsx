import { useAuth } from "@/contexts/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert, UserRound } from "lucide-react";

interface RoleIndicatorProps {
  requiredRole: "admin" | "user";
  showMessage?: boolean;
}

export const RoleIndicator = ({ requiredRole, showMessage = true }: RoleIndicatorProps) => {
  const { isAdminUser, user } = useAuth();
  
  // If user is not logged in, don't show anything
  if (!user) return null;
  
  const isAdmin = isAdminUser();
  const currentRole = isAdmin ? "admin" : "user";
  const hasAccess = 
    (requiredRole === "admin" && isAdmin) || 
    (requiredRole === "user" && !isAdmin);
  
  if (!showMessage) return null;
  
  return (
    <Alert className={`my-4 ${hasAccess ? "bg-green-50" : "bg-red-50"}`}>
      {isAdmin ? (
        <ShieldAlert className={`h-4 w-4 ${hasAccess ? "text-green-600" : "text-red-600"}`} />
      ) : (
        <UserRound className={`h-4 w-4 ${hasAccess ? "text-green-600" : "text-red-600"}`} />
      )}
      <AlertTitle>
        {hasAccess 
          ? `You have ${currentRole} access to this page` 
          : `You don't have access to this page`}
      </AlertTitle>
      <AlertDescription>
        {hasAccess 
          ? `This page requires ${requiredRole} role which matches your current role (${currentRole}).` 
          : `This page requires ${requiredRole} role but your current role is ${currentRole}.`}
      </AlertDescription>
    </Alert>
  );
}; 