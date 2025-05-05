import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface LoaderProps {
  size?: number;
  className?: string;
}

export const Loader = ({ size = 24, className }: LoaderProps) => {
  return (
    <Loader2 
      className={cn("animate-spin text-muted-foreground", className)} 
      size={size} 
    />
  );
}; 