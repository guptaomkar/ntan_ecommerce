import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

// AdminRoute: Only accessible by admin users
export const AdminRoute = () => {
  const { isLoggedIn, isAdminUser } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdminUser()) {
    // Redirect non-admin users to home page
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

  // Check for hardcoded company owner email
  const userEmail = localStorage.getItem('userEmail');
  if (userEmail === 'owner@company.com') {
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
  const { isLoggedIn } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Render the child routes
  return <Outlet />;
}; 