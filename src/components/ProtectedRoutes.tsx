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

// UserRoute: Only accessible by regular users, not admins
export const UserRoute = () => {
  const { isLoggedIn, isRegularUser } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    // Redirect to login if not logged in
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isRegularUser()) {
    // Redirect admin users to admin dashboard
    return <Navigate to="/admin" replace />;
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