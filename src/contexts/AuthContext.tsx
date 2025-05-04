import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

// Create a simple inline implementation of the required API methods
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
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

// Define types
type User = {
  _id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  isCompany: boolean;
  accessToken?: string;
  refreshToken?: string;
};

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

  useEffect(() => {
    // Check if user is already logged in
    const sessionInfo = localStorage.getItem('userSession');
    
    if (sessionInfo) {
      try {
        const session: AuthSession = JSON.parse(sessionInfo);
        
        // Check if session is still valid
        if (isSessionValid(session)) {
          setUser(session.user);
          setIsLoggedIn(true);
          
          // Also set legacy userInfo for backward compatibility
          localStorage.setItem('userInfo', JSON.stringify(session.user));
          localStorage.setItem('isLoggedIn', 'true');
          
          // Set admin flag if user is an admin
          if (session.user.isAdmin) {
            localStorage.setItem('isAdmin', 'true');
          }
          
          // Setup token refresh if refresh token exists
          if (session.user.refreshToken) {
            setupTokenRefresh(session.user.refreshToken);
          }
          
          // Check if the user has a pending admin request
          checkAdminRequestStatus()
            .then(hasPending => {
              console.log('User has pending admin request:', hasPending);
            })
            .catch(err => {
              console.error('Error checking admin request status on load:', err);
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
      // Special case for company owner credentials
      if (email === 'owner@company.com' && password === 'company123') {
        // Perform normal login to get user data from server
        const response = await userAPI.login(email, password);
        let userData: User = response.data;
        
        // Override user data with company owner role
        userData = {
          ...userData,
          isAdmin: true,    // Company owner has isAdmin=true
          isCompany: true   // Company owner has isCompany=true
        };
        
        // Create and store session with company role
        const session = createSession(userData);
        localStorage.setItem('userSession', JSON.stringify(session));
        
        // Set additional flags for compatibility
        localStorage.setItem('userInfo', JSON.stringify(userData));
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userName', userData.name);
        localStorage.setItem('userEmail', userData.email);
        localStorage.setItem('isAdmin', 'true');
        localStorage.setItem('isCompany', 'true');
        
        // Update state with company owner role
        setUser(userData);
        setIsLoggedIn(true);
        
        // Setup token refresh if refresh token exists
        if (userData.refreshToken) {
          setupTokenRefresh(userData.refreshToken);
        }
        
        return;
      }
      
      // Normal login flow for other accounts
      const response = await userAPI.login(email, password);
      const userData: User = response.data;
      
      // Create and store session
      updateSessionStorage(userData);
      
      // Update state
      setUser(userData);
      setIsLoggedIn(true);
      
      // Setup token refresh if refresh token exists
      if (userData.refreshToken) {
        setupTokenRefresh(userData.refreshToken);
      }
      
      // Check for pending admin requests right after login
      try {
        await checkAdminRequestStatus();
      } catch (err) {
        console.error('Error checking admin request status after login:', err);
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const performLogout = () => {
    // Clear all authentication data
    localStorage.removeItem('userSession');
    localStorage.removeItem('userInfo');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    
    // Clear token refresh interval
    if (refreshIntervalId) {
      clearInterval(refreshIntervalId);
      setRefreshIntervalId(null);
    }
    
    setUser(null);
    setIsLoggedIn(false);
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
    return (user?.isAdmin && user?.isCompany) || user?.email === 'owner@company.com';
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