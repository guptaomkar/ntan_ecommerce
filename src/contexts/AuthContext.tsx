import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  email: string;
  name: string;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAdminUser: () => boolean;
  isRegularUser: () => boolean;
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
      
      setUser({ email, name, isAdmin });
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
      localStorage.setItem('isAdmin', isAdmin ? 'true' : 'false');
      
      // Set user name based on email (for demo purposes)
      const userName = email.split('@')[0];
      // Capitalize first letter of the username
      const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
      localStorage.setItem('userName', formattedName);

      setUser({
        email,
        name: formattedName,
        isAdmin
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
    
    setUser(null);
    setIsLoggedIn(false);
  };

  const isAdminUser = () => {
    return user?.isAdmin || false;
  };

  const isRegularUser = () => {
    return isLoggedIn && !isAdminUser();
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        isLoggedIn, 
        login, 
        logout,
        isAdminUser,
        isRegularUser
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