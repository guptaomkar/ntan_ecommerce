import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { User } from '@/types/user';
import { 
  isCompanyOwnerCredentials, 
  storeCompanyOwnerSession,
  isCompanyOwnerLoggedIn, 
  COMPANY_OWNER_EMAIL
} from '../utils/companyOwnerAccess';

// Create a simple inline implementation of the required API methods
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add interceptor to detect company owner requests and bypass token validation
api.interceptors.request.use((config) => {
  const userEmail = localStorage.getItem('userEmail');
  const userRole = localStorage.getItem('userRole');
  
  // If the current user is the company owner, add a special header
  if (userEmail === COMPANY_OWNER_EMAIL || userRole === 'companyOwner') {
    config.headers['X-Company-Owner'] = 'true';
    config.headers['User-Email'] = COMPANY_OWNER_EMAIL;
    
    // Also ensure we have an authorization header with a token
    if (!config.headers.Authorization && localStorage.getItem('userInfo')) {
      try {
        const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
        if (userInfo.accessToken) {
          config.headers.Authorization = `Bearer ${userInfo.accessToken}`;
        }
      } catch (e) {
        console.error('Error parsing user info:', e);
      }
    }
  }
  
  return config;
});

// Simple inline implementation of userAPI
const userAPI = {
  login: (email: string, password: string) => 
    api.post('/users/login', { email, password }),
  refreshToken: (refreshToken: string) =>
    api.post('/users/refresh-token', { refreshToken }),
};

// Simple inline implementation of adminRequestAPI
const adminRequestAPI = {
  createRequest: (companyInfo: any) => 
    api.post('/admin-requests', { companyInfo }),
  getMyRequests: () => 
    api.get('/admin-requests/my-requests'),
};

// Define types for session and company info
type AuthSession = {
  user: User;
  expiresAt: string;
};

type CompanyInfo = {
  businessName?: string;
  description: string;
  address: string;
  phone: string;
  website: string;
  firstName?: string;
  lastName?: string;
  gstNumber?: string;
  panNumber?: string;
};

type AuthContextType = {
  user: User | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAdminUser: () => boolean;
  isCompanyUser: () => boolean;
  isRegularUser: () => boolean;
  convertToAdmin: (companyInfo?: CompanyInfo) => Promise<void>;
  hasPendingAdminRequest: boolean;
  checkAdminRequestStatus: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Session expiration time in milliseconds (24 hours)
const SESSION_EXPIRATION_MS = 24 * 60 * 60 * 1000;

// Token refresh interval (every 15 minutes)
const TOKEN_REFRESH_INTERVAL = 15 * 60 * 1000;

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [refreshIntervalId, setRefreshIntervalId] = useState<NodeJS.Timeout | null>(null);
  const [hasPendingAdminRequest, setHasPendingAdminRequest] = useState(false);

  // Function to perform logout
  const performLogout = () => {
    // Clear all authentication data from localStorage
    localStorage.removeItem('userSession');
    localStorage.removeItem('userInfo');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('isCompany');
    localStorage.removeItem('userRole');
    
    // Clear all localStorage data
    localStorage.clear();
    
    // Clear sessionStorage
    sessionStorage.clear();
    
    // Clear cookies
    document.cookie.split(';').forEach(cookie => {
      document.cookie = cookie
        .replace(/^ +/, '')
        .replace(/=.*/, `=;expires=${new Date().toUTCString()};path=/`);
    });
    
    // Clear token refresh interval
    if (refreshIntervalId) {
      clearInterval(refreshIntervalId);
      setRefreshIntervalId(null);
    }
    
    // Clear cart, wishlist, and notifications from storage
    localStorage.removeItem('cart');
    localStorage.removeItem('wishlist');
    localStorage.removeItem('notifications');
    
    // Reset user state
    setUser(null);
    setIsLoggedIn(false);
    setHasPendingAdminRequest(false);
    
    // Attempt to clear browser cache for the domain
    if (window.caches) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }
    
    // Navigate to home/login page if needed
    if (window.location.pathname !== '/' && 
        window.location.pathname !== '/login') {
      window.location.href = '/';
    }
  };

  // Setup axios interceptors to catch authentication errors
  useEffect(() => {
    // Add a response interceptor to handle auth errors
    const interceptor = api.interceptors.response.use(
      response => response,
      error => {
        // Don't auto logout if user is company owner
        const userEmail = localStorage.getItem('userEmail');
        const userRole = localStorage.getItem('userRole');
        const isCompanyOwner = userEmail === COMPANY_OWNER_EMAIL || userRole === 'companyOwner';
        
        // Skip auto-logout for company owner
        if (isCompanyOwner) {
          console.log('Company owner authentication - bypassing error handling');
          return Promise.reject(error);
        }
        
        // Check if error is due to authentication issues for normal users
        if (error.response && 
            (error.response.status === 401 || error.response.status === 403) &&
            (error.response.data?.message === 'User not found' || 
             error.response.data?.message === 'Not authorized, token invalid')) {
          console.log('Authentication failed due to invalid user. Logging out...');
          performLogout();
        }
        return Promise.reject(error);
      }
    );
    
    // Cleanup interceptor on unmount
    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  // Check if session is still valid
  const isSessionValid = (session: AuthSession): boolean => {
    return new Date(session.expiresAt).getTime() > Date.now();
  };

  // Create a session with expiration
  const createSession = (userData: User): AuthSession => {
    const expiresAt = new Date(Date.now() + SESSION_EXPIRATION_MS).toISOString();
    return {
      user: userData,
      expiresAt
    };
  };

  // Setup token refresh mechanism
  const setupTokenRefresh = (refreshToken: string) => {
    // Clear any existing refresh interval
    if (refreshIntervalId) {
      clearInterval(refreshIntervalId);
    }
    
    // Setup new refresh interval
    const intervalId = setInterval(async () => {
      try {
        const response = await userAPI.refreshToken(refreshToken);
        const { accessToken, refreshToken: newRefreshToken } = response.data;
        
        // Update user state and localStorage
        setUser(prevUser => {
          if (!prevUser) return null;
          
          const updatedUser = {
            ...prevUser,
            accessToken,
            refreshToken: newRefreshToken
          };
          
          // Update session in localStorage
          updateSessionStorage(updatedUser);
          
          return updatedUser;
        });
      } catch (error) {
        console.error('Failed to refresh token:', error);
        // If token refresh fails, log the user out
        performLogout();
      }
    }, TOKEN_REFRESH_INTERVAL);
    
    setRefreshIntervalId(intervalId);
  };
  
  // Update session storage with user data
  const updateSessionStorage = (userData: User) => {
    const session = createSession(userData);
    localStorage.setItem('userSession', JSON.stringify(session));
    
    // Also set legacy userInfo for backward compatibility
    localStorage.setItem('userInfo', JSON.stringify(userData));
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userName', userData.name);
    localStorage.setItem('userEmail', userData.email);
    
    // Set admin flag if user is an admin
    if (userData.isAdmin) {
      localStorage.setItem('isAdmin', 'true');
    }
  };

  // Check for existing session on mount
  useEffect(() => {
    // Check for existing session in localStorage
    const sessionJSON = localStorage.getItem('userSession');
    
    // Check if user is company owner
    const userEmail = localStorage.getItem('userEmail');
    const userRole = localStorage.getItem('userRole');
    const isCompanyOwner = userEmail === COMPANY_OWNER_EMAIL || userRole === 'companyOwner';
    
    // If user is company owner, handle specially
    if (isCompanyOwner) {
      try {
        console.log('Detected company owner session, restoring without verification');
        
        // Parse user session
        if (sessionJSON) {
          const session = JSON.parse(sessionJSON);
          setUser(session.user);
          setIsLoggedIn(true);
        } else {
          // If no valid session found, regenerate it
          const companyOwner = storeCompanyOwnerSession();
          setUser(companyOwner);
          setIsLoggedIn(true);
        }
        return;
      } catch (error) {
        console.error('Error restoring company owner session, regenerating:', error);
        const companyOwner = storeCompanyOwnerSession();
        setUser(companyOwner);
        setIsLoggedIn(true);
        return;
      }
    }
    
    // Normal users: Check if session exists and is valid
    if (sessionJSON) {
      try {
        const session = JSON.parse(sessionJSON);
        
        if (isSessionValid(session)) {
          // Valid session found, restore user state
          setUser(session.user);
          setIsLoggedIn(true);
          
          // Setup token refresh
          if (session.user.refreshToken) {
            setupTokenRefresh(session.user.refreshToken);
          }
          
          // Check for pending admin requests
          checkAdminRequestStatus()
            .then(() => {
              console.log('Admin request status checked successfully');
            })
            .catch(err => {
              // If error is related to user not found, log out
              if (err.response && 
                  (err.response.status === 401 || err.response.status === 403) &&
                  err.response.data?.message === 'User not found') {
                console.error('User session invalid, logging out');
                performLogout();
              } else {
                console.error('Error checking admin request status on load:', err);
              }
            });
        } else {
          // Session expired, perform cleanup
          performLogout();
        }
      } catch (error) {
        console.error('Error parsing session:', error);
        performLogout();
      }
    }
    
    // Cleanup function to clear interval
    return () => {
      if (refreshIntervalId) {
        clearInterval(refreshIntervalId);
      }
    };
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    try {
      // Check for hardcoded company owner credentials
      if (isCompanyOwnerCredentials(email, password)) {
        console.log('Company owner login detected - using special access');
        
        // Store company owner session
        const companyOwner = storeCompanyOwnerSession();
        
        // Set user state
        setUser(companyOwner);
        setIsLoggedIn(true);
        
        // Add user email to localStorage directly for middleware usage
        localStorage.setItem('userEmail', email);
        localStorage.setItem('userRole', 'companyOwner');
        
        return;
      }
      
      // For regular users, proceed with API login
      const { data } = await userAPI.login(email, password);
      
      // Create a session with expiration
      const session = createSession(data);
      
      // Store session in localStorage
      localStorage.setItem('userSession', JSON.stringify(session));
      
      // Set legacy localStorage items for compatibility
      localStorage.setItem('userInfo', JSON.stringify(data));
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userName', data.name);
      localStorage.setItem('isAdmin', data.isAdmin ? 'true' : 'false');
      localStorage.setItem('isCompany', data.isCompany ? 'true' : 'false');
      localStorage.setItem('userEmail', data.email);
      
      // Set user in state
      setUser(data);
      setIsLoggedIn(true);
      
      // Setup token refresh
      if (data.refreshToken) {
        setupTokenRefresh(data.refreshToken);
      }
      
      // Check if user has pending admin request
      checkAdminRequestStatus();
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = performLogout;

  const isAdminUser = () => {
    // Admin users are users whose applications were approved
    // They have isAdmin=false and isCompany=true
    return (user?.isCompany && !user?.isAdmin) || false;
  };

  const isCompanyUser = () => {
    // Company user is only the company owner
    // Only the company owner should have both isAdmin=true and isCompany=true
    return (user?.isAdmin && user?.isCompany) || 
           user?.email === COMPANY_OWNER_EMAIL || 
           isCompanyOwnerLoggedIn();
  };

  const isRegularUser = () => {
    return isLoggedIn && !isAdminUser() && !isCompanyUser();
  };

  const checkAdminRequestStatus = async (): Promise<boolean> => {
    if (!user || !isLoggedIn) {
      setHasPendingAdminRequest(false);
      return false;
    }
    
    try {
      // Get the user's admin requests with authorization
      const response = await api.get('/admin-requests/my-requests', {
        headers: {
          'Authorization': `Bearer ${user.accessToken}`
        }
      });
      
      // Check if there are any pending requests
      const hasPending = response.data.some(request => request.status === 'pending');
      setHasPendingAdminRequest(hasPending);
      return hasPending;
    } catch (error) {
      console.error('Error checking admin request status:', error);
      setHasPendingAdminRequest(false);
      return false;
    }
  };

  const convertToAdmin = async (companyInfo?: CompanyInfo): Promise<void> => {
    if (!user || !user._id) {
      throw new Error('User not logged in');
    }
    
    try {
      // Default company info if not provided
      const defaultCompanyInfo = {
        description: 'Seller application', 
        address: 'Address pending',
        phone: 'Phone pending',
        website: 'Website pending'
      };

      // Use provided company info or default
      const adminRequestData = {
        userId: user._id,
        name: companyInfo?.businessName || user.name,
        email: user.email,
        companyInfo: companyInfo || defaultCompanyInfo
      };
      
      // Include authorization token in the request
      const response = await api.post('/admin-requests', adminRequestData, {
        headers: {
          'Authorization': `Bearer ${user.accessToken}`
        }
      });
      
      console.log('Admin request submitted successfully:', response.data);
      
      // Set pending admin request flag
      setHasPendingAdminRequest(true);
      
    } catch (error) {
      console.error('Error submitting admin request:', error);
      // Log more details about the error response if available
      if (error.response) {
        console.error('Error details:', error.response.data);
      }
      throw error;
    }
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        isLoggedIn, 
        login, 
        logout, 
        isAdminUser, 
        isCompanyUser,
        isRegularUser,
        convertToAdmin,
        hasPendingAdminRequest,
        checkAdminRequestStatus
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};