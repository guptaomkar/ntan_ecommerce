import { useAuth } from "@/contexts/AuthContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert, UserRound } from "lucide-react";

interface RoleIndicatorProps {
  requiredRole: "admin" | "user";
  showMessage?: boolean;
}

export const RoleIndicator = ({ requiredRole, showMessage = true }: RoleIndicatorProps) => {
  // Always return null to hide the component completely
  return null;
}; 