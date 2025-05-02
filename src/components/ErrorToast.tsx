import React from "react";
import { toast } from "sonner";
import { AlertCircle, X } from "lucide-react";

interface ErrorToastProps {
  title?: string;
  message: string;
  duration?: number;
  position?: "top-center" | "top-right" | "bottom-center" | "bottom-right";
  onDismiss?: () => void;
}

/**
 * A reusable component for displaying error toast notifications
 */
const ErrorToast: React.FC<ErrorToastProps> = ({
  title = "Error",
  message,
  duration = 5000,
  position = "top-center",
  onDismiss,
}) => {
  return (
    <div className="flex items-start gap-2 p-2 bg-white border-l-4 border-red-500 shadow-md rounded-md">
      <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <h3 className="font-medium text-gray-900">{title}</h3>
        <p className="text-sm text-gray-600">{message}</p>
      </div>
      <button
        onClick={onDismiss}
        className="text-gray-400 hover:text-gray-600"
        aria-label="Close"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

/**
 * Utility function to show an error toast message
 */
export const showErrorToast = (
  message: string,
  options?: Omit<ErrorToastProps, "message">
) => {
  toast.custom((id) => (
    <ErrorToast
      {...options}
      message={message}
      onDismiss={() => toast.dismiss(id)}
    />
  ));
};

export default ErrorToast;