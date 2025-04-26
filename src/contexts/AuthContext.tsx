import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  email: string;
  name: string;
  isAdmin: boolean;
  isCompany: boolean;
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

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  useEffect(() => {
    // Check if user is already logged in
    const loggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    if (loggedIn) {
      const email = localStorage.getItem('userEmail') || '';
      const name = localStorage.getItem('userName') || '';
      const isAdmin = localStorage.getItem('isAdmin') === 'true';
      const isCompany = localStorage.getItem('isCompany') === 'true';
      
      setUser({ email, name, isAdmin, isCompany });
      setIsLoggedIn(true);
    }
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    try {
      // Store login state
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userEmail', email);
      
      // Check if this is an admin email (for demo purposes)
      const isAdmin = email.includes('admin') || email === 'test@example.com';
      // Check if this is a company email (for demo purposes)
      const isCompany = email.includes('company') || email === 'company@example.com';
      
      localStorage.setItem('isAdmin', isAdmin ? 'true' : 'false');
      localStorage.setItem('isCompany', isCompany ? 'true' : 'false');
      
      // Set user name based on email (for demo purposes)
      const userName = email.split('@')[0];
      // Capitalize first letter of the username
      const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
      localStorage.setItem('userName', formattedName);

      setUser({
        email,
        name: formattedName,
        isAdmin,
        isCompany
      });
      setIsLoggedIn(true);
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('isCompany');
    
    setUser(null);
    setIsLoggedIn(false);
  };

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
    if (!user) {
      throw new Error('User not logged in');
    }
    
    // Update local storage
    localStorage.setItem('isAdmin', 'true');
    
    // Update user state
    setUser({
      ...user,
      isAdmin: true
    });
    
    return Promise.resolve();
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