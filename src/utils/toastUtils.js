/**
 * Toast Utilities for consistent toast message handling
 * 
 * This utility extends the default toast functionality to support
 * multiple usage patterns across the application.
 */

let toastInstance = null;

// Initialize the toast instance reference
export const initToast = (toastRef) => {
  toastInstance = toastRef;
};

// Success toast - supports both direct call and object pattern
export const successToast = (message) => {
  if (!toastInstance) {
    console.warn('Toast not initialized');
    return;
  }
  
  if (typeof message === 'string') {
    // Handle direct string call (toast.success("message"))
    toastInstance({
      title: "Success",
      description: message,
      variant: "default",
    });
  } else {
    // Handle object pattern
    toastInstance({
      title: message.title || "Success",
      description: message.description || "",
      variant: "default",
      ...message
    });
  }
};

// Error toast - supports both direct call and object pattern
export const errorToast = (message) => {
  if (!toastInstance) {
    console.warn('Toast not initialized');
    return;
  }
  
  if (typeof message === 'string') {
    // Handle direct string call (toast.error("message"))
    toastInstance({
      title: "Error",
      description: message,
      variant: "destructive",
    });
  } else {
    // Handle object pattern
    toastInstance({
      title: message.title || "Error",
      description: message.description || "",
      variant: "destructive",
      ...message
    });
  }
};

// Warning toast
export const warningToast = (message) => {
  if (!toastInstance) {
    console.warn('Toast not initialized');
    return;
  }
  
  if (typeof message === 'string') {
    toastInstance({
      title: "Warning",
      description: message,
      variant: "default",
    });
  } else {
    toastInstance({
      title: message.title || "Warning",
      description: message.description || "",
      variant: "default",
      ...message
    });
  }
};

// Default toast with custom configuration
export const customToast = (config) => {
  if (!toastInstance) {
    console.warn('Toast not initialized');
    return;
  }
  
  toastInstance(config);
};

// Create a compatible toast object that mimics the original toast API
export const createCompatibleToast = (toastRef) => {
  initToast(toastRef);
  
  return {
    // Original toast function
    ...toastRef,
    
    // Compatible methods
    success: successToast,
    error: errorToast,
    warning: warningToast,
    custom: customToast
  };
}; 