import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// Category interface definition
export interface Category {
  id: string;
  name: string;
  path: string;
  image: string;
  bannerImage: string;
  companyId?: string; // Added to track which company created the category
}

// Define the API response interface
interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

// Create an API instance with authorization headers
const createApiInstance = () => {
  const api = axios.create({
    baseURL: '/api',
    headers: {
      'Content-Type': 'application/json',
    }
  });

  // Add authorization header to all requests
  api.interceptors.request.use((config) => {
    // Get token from localStorage
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
    if (userInfo && userInfo.accessToken) {
      config.headers.Authorization = `Bearer ${userInfo.accessToken}`;
    }
    return config;
  }, (error) => {
    return Promise.reject(error);
  });

  return api;
};

// Real API implementation using axios
const productAPI = {
  getAllCategories: (): Promise<ApiResponse<any[]>> => {
    const api = createApiInstance();
    return api.get('/products/categories/all')
      .then(response => {
        return { data: response.data };
      })
      .catch(error => {
        console.error("Error fetching categories:", error);
        throw error;
      });
  },
  
  createCategory: (categoryData: any): Promise<ApiResponse<any>> => {
    const api = createApiInstance();
    return api.post('/products/categories', categoryData)
      .then(response => {
        return { data: response.data };
      })
      .catch(error => {
        console.error("Error creating category:", error);
        throw error;
      });
  },
  
  updateCategory: (categoryId: string, categoryData: any): Promise<ApiResponse<any>> => {
    const api = createApiInstance();
    return api.put(`/products/categories/${categoryId}`, categoryData)
      .then(response => {
        return { data: response.data };
      })
      .catch(error => {
        console.error("Error updating category:", error);
        throw error;
      });
  },
  
  deleteCategory: (categoryId: string): Promise<ApiResponse<any>> => {
    const api = createApiInstance();
    return api.delete(`/products/categories/${categoryId}`)
      .then(response => {
        return { data: response.data };
      })
      .catch(error => {
        console.error("Error deleting category:", error);
        throw error;
      });
  }
};

interface CategoryContextType {
  categories: Category[];
  addCategory: (category: Omit<Category, 'id'>) => void;
  deleteCategory: (id: string) => void;
  updateCategory: (id: string, updatedCategory: Partial<Omit<Category, 'id'>>) => void;
  loading: boolean;
  error: string | null;
  refreshCategories: () => Promise<void>;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const useCategories = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
};

// Fallback categories if API fails
const fallbackCategories: Category[] = [
  {
    id: 'smartphones',
    name: 'Smartphones',
    path: '/category/smartphones',
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
    bannerImage: "https://images.unsplash.com/photo-1616348436168-de43ad0db179?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80"
  },
  {
    id: 'shoes',
    name: 'Shoes',
    path: '/category/shoes',
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
    bannerImage: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?ixlib=rb-4.0.3&auto=format&fit=crop&w=1470&q=80"
  },
  {
    id: 'fashion',
    name: 'Fashion',
    path: '/category/fashion',
    image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
    bannerImage: "https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=1471&q=80"
  },
  {
    id: 'electronics',
    name: 'Electronics',
    path: '/category/electronics',
    image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=800&q=80",
    bannerImage: "https://images.unsplash.com/photo-1550009158-9ebf69173e03?ixlib=rb-4.0.3&auto=format&fit=crop&w=1471&q=80"
  }
];

export const CategoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [fetchTrigger, setFetchTrigger] = useState(0);

  useEffect(() => {
    // Load user info from localStorage
    const userInfoStr = localStorage.getItem("userInfo");
    if (userInfoStr) {
      try {
        const parsedUserInfo = JSON.parse(userInfoStr);
        setUserInfo(parsedUserInfo);
      } catch (err) {
        console.error("Error parsing user info:", err);
      }
    }
  }, []);

  // Function to fetch categories
  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      console.log('Fetching categories from API...');
      const response = await productAPI.getAllCategories();
      
      if (response.data && Array.isArray(response.data)) {
        console.log('Successfully fetched categories from API:', response.data);
        
        // Filter categories based on user role
        let filteredCategories = response.data;
        
        // If this is a regular user (not company or admin), only show published categories
        if (userInfo && !userInfo.isCompany && !userInfo.isAdmin) {
          filteredCategories = response.data.filter((cat: any) => 
            cat.isPublished !== false
          );
        }
        
        // Transform API response to match our Category interface
        const apiCategories = filteredCategories.map((cat: any) => ({
          id: cat._id || cat.id,
          name: cat.name,
          path: `/category/${cat.slug || cat._id || cat.id}`,
          image: cat.image || "https://via.placeholder.com/800x800",
          bannerImage: cat.bannerImage || "https://via.placeholder.com/1470x600",
          companyId: cat.companyId || cat.userId
        }));
        
        setCategories(apiCategories);
        setError(null);
      } else {
        throw new Error('Invalid response format from API');
      }
    } catch (err: any) {
      console.error("Error fetching categories from API:", err);
      setError("Failed to load categories from API");
      
      // Only use fallback if we've never successfully loaded categories before
      if (categories.length === 0) {
        setCategories(fallbackCategories);
      }
    } finally {
      setLoading(false);
    }
  }, [userInfo]);

  // Function to manually refresh categories
  const refreshCategories = useCallback(async () => {
    // Only trigger refresh if not already loading
    if (!loading) {
      setFetchTrigger(prev => prev + 1);
    }
    return Promise.resolve();
  }, [loading]);

  // Fetch categories on component mount, when userInfo changes, or when fetchTrigger changes
  useEffect(() => {
    fetchCategories();
  }, [userInfo, fetchTrigger]);

  const addCategory = async (category: Omit<Category, 'id'>) => {
    try {
      // Make API call to add category
      const response = await productAPI.createCategory({
        name: category.name,
        image: category.image,
        bannerImage: category.bannerImage
      });
      
      if (response.data) {
        // Add the new category with the ID from the server
        const newCategory: Category = {
          id: response.data._id || response.data.id,
          name: category.name,
          path: `/category/${response.data.slug || response.data._id || response.data.id}`,
          image: category.image,
          bannerImage: category.bannerImage,
          companyId: userInfo?.id || userInfo?._id
        };
        
        setCategories(prev => [...prev, newCategory]);
        
        // Trigger refresh of categories from server
        setFetchTrigger(prev => prev + 1);
      }
    } catch (error) {
      console.error("Error adding category:", error);
      setError("Failed to add category");
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      // Make API call to delete category
      await productAPI.deleteCategory(id);
      
      // Update local state
      setCategories(prev => prev.filter(category => category.id !== id));
      
      // Trigger refresh of categories from server
      setFetchTrigger(prev => prev + 1);
    } catch (error) {
      console.error("Error deleting category:", error);
      setError("Failed to delete category");
    }
  };

  const updateCategory = async (id: string, updatedCategory: Partial<Omit<Category, 'id'>>) => {
    try {
      // Make API call to update category
      await productAPI.updateCategory(id, updatedCategory);
      
      // Update local state
      setCategories(prev => 
        prev.map(category => 
          category.id === id 
            ? { ...category, ...updatedCategory } 
            : category
        )
      );
      
      // Trigger refresh of categories from server
      setFetchTrigger(prev => prev + 1);
    } catch (error) {
      console.error("Error updating category:", error);
      setError("Failed to update category");
    }
  };

  const value = {
    categories,
    addCategory,
    deleteCategory,
    updateCategory,
    loading,
    error,
    refreshCategories
  };

  return (
    <CategoryContext.Provider value={value}>
      {children}
    </CategoryContext.Provider>
  );
};
