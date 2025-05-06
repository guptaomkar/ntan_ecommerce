import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { isCompanyOwnerLoggedIn } from '../utils/companyOwnerAccess';

// AdminRoute: Only accessible by admin users
export const AdminRoute = () => {
  const { isLoggedIn, isAdminUser, hasPendingAdminRequest, checkAdminRequestStatus } = useAuth();
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      await checkAdminRequestStatus();
      setIsChecking(false);
    };
    
    checkStatus();
  }, [checkAdminRequestStatus]);

  if (isChecking) {
    // Show nothing while checking (or add a loading spinner)
    return null;
  }
  
  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  if (hasPendingAdminRequest) {
    // Redirect to pending admin page if request is pending
    return <Navigate to="/admin-pending" replace />;
  }

  if (!isAdminUser()) {
    // Redirect non-admin users to home page
    return <Navigate to="/" replace />;
  }

  // Render the child routes
  return <Outlet />;
};

// AdminPendingRoute: Route for users with pending admin requests
export const AdminPendingRoute = () => {
  const { isLoggedIn, hasPendingAdminRequest, checkAdminRequestStatus } = useAuth();
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      await checkAdminRequestStatus();
      setIsChecking(false);
    };
    
    checkStatus();
  }, [checkAdminRequestStatus]);

  if (isChecking) {
    // Show nothing while checking (or add a loading spinner)
    return null;
  }
  
  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  if (!hasPendingAdminRequest) {
    // Redirect to home if no pending request
    return <Navigate to="/" replace />;
  }

  // Render the child routes
  return <Outlet />;
};

// CompanyRoute: Only accessible by company users
export const CompanyRoute = () => {
  const { isLoggedIn, isCompanyUser } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check for hardcoded company owner - use utility function
  if (isCompanyOwnerLoggedIn()) {
    // Allow direct access for company owner
    return <Outlet />;
  }

  if (!isCompanyUser()) {
    // Redirect non-company users to home page
    return <Navigate to="/" replace />;
  }

  // Render the child routes
  return <Outlet />;
};

// UserRoute: Only accessible by regular users, not admins or company
export const UserRoute = () => {
  const { isLoggedIn, isRegularUser } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isRegularUser()) {
    // Redirect admin users to admin dashboard or company users to company dashboard
    const { isAdminUser, isCompanyUser } = useAuth();
    if (isAdminUser()) {
      return <Navigate to="/admin" replace />;
    }
    if (isCompanyUser()) {
      return <Navigate to="/company" replace />;
    }
    return <Navigate to="/" replace />;
  }

  // Render the child routes
  return <Outlet />;
};

// ProtectedRoute: Only accessible by any logged-in user
export const ProtectedRoute = () => {
  const { isLoggedIn, hasPendingAdminRequest, checkAdminRequestStatus } = useAuth();
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      await checkAdminRequestStatus();
      setIsChecking(false);
    };
    
    checkStatus();
  }, [checkAdminRequestStatus]);

  if (isChecking) {
    // Show nothing while checking (or add a loading spinner)
    return null;
  }
  
  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user has a pending admin request, redirect to the pending page
  if (hasPendingAdminRequest) {
    // Only redirect if not already on the admin-pending page
    if (location.pathname !== '/admin-pending') {
      return <Navigate to="/admin-pending" replace />;
    }
  }

  // Render the child routes
  return <Outlet />;
}; 