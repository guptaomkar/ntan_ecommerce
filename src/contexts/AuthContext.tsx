import React, { createContext, useState, useContext, useEffect } from 'react';
import { userAPI } from '../lib/api/apiService';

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

type AuthContextType = {
  user: User | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAdminUser: () => boolean;
  isCompanyUser: () => boolean;
  isRegularUser: () => boolean;
  convertToAdmin: () => Promise<void>;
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
        
        // Override user data with company role regardless of database settings
        userData = {
          ...userData,
          isAdmin: true,
          isCompany: true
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
        
        // Update state with company role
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
    return user?.isAdmin || false;
  };

  const isCompanyUser = () => {
    // Hardcoded company owner check
    if (user && user.email === 'owner@company.com') {
      return true;
    }
    return user?.isCompany || false;
  };

  const isRegularUser = () => {
    return isLoggedIn && !isAdminUser() && !isCompanyUser();
  };

  const convertToAdmin = async (): Promise<void> => {
    if (!user || !user._id) {
      throw new Error('User not logged in');
    }
    
    try {
      // Call the MongoDB API to convert user to admin
      const response = await userAPI.convertToAdmin(user._id);
      const updatedUserData = response.data;
      
      // Update user with admin privileges
      const updatedUser = {
        ...user,
        isAdmin: true
      };
      
      // Update session with the updated user data
      updateSessionStorage(updatedUser);
      
      // Update user state
      setUser(updatedUser);
    } catch (error) {
      console.error('Error converting to admin:', error);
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
        convertToAdmin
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