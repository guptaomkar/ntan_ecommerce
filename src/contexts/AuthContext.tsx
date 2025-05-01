import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { userAPI } from '../lib/api/apiService';

interface User {
  _id?: string;
  email: string;
  name: string;
  isAdmin: boolean;
  isCompany: boolean;
  profile?: any;
  token?: string;
}

interface AuthSession {
  user: User;
  expiresAt: string; // ISO date string for token expiration
}

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAdminUser: () => boolean;
  isCompanyUser: () => boolean;
  isRegularUser: () => boolean;
  convertToAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Set session expiration to 2 months (in milliseconds)
const SESSION_EXPIRATION_MS = 60 * 24 * 60 * 60 * 1000; // 60 days

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  // Check if the stored session is valid (not expired)
  const isSessionValid = (session: AuthSession): boolean => {
    const expiryDate = new Date(session.expiresAt);
    const currentDate = new Date();
    return currentDate < expiryDate;
  };

  // Create a session with expiration
  const createSession = (userData: User): AuthSession => {
    const expiresAt = new Date(Date.now() + SESSION_EXPIRATION_MS).toISOString();
    return {
      user: userData,
      expiresAt
    };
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
        } else {
          // Session expired, perform cleanup
          console.log("Session expired. Logging out.");
          performLogout();
        }
      } catch (error) {
        console.error('Error parsing session:', error);
        performLogout();
      }
    }
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    try {
      // Call the MongoDB API to authenticate
      const response = await userAPI.login(email, password);
      const userData = response.data;
      
      // Create a session with expiration
      const session = createSession(userData);
      
      // Store session data in localStorage
      localStorage.setItem('userSession', JSON.stringify(session));
      
      // Also set legacy userInfo and flags for backward compatibility
      localStorage.setItem('userInfo', JSON.stringify(userData));
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userName', userData.name || '');
      localStorage.setItem('userEmail', userData.email || '');
      
      if (userData.isAdmin) {
        localStorage.setItem('isAdmin', 'true');
      }
      
      setUser(userData);
      setIsLoggedIn(true);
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
    
    setUser(null);
    setIsLoggedIn(false);
  };

  const logout = performLogout;

  const isAdminUser = () => {
    return user?.isAdmin || false;
  };

  const isCompanyUser = () => {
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
      const sessionInfo = localStorage.getItem('userSession');
      if (sessionInfo) {
        const session: AuthSession = JSON.parse(sessionInfo);
        const updatedSession = {
          ...session,
          user: updatedUser
        };
        localStorage.setItem('userSession', JSON.stringify(updatedSession));
      }
      
      // Update legacy storage as well
      localStorage.setItem('userInfo', JSON.stringify(updatedUser));
      localStorage.setItem('isAdmin', 'true');
      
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

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};