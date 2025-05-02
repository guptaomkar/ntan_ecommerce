import React, { createContext, useContext, useState, useEffect } from 'react';
import { productAPI } from '@/lib/api/apiService';

export interface Category {
  id: string;
  name: string;
  path: string;
  image: string;
  bannerImage: string;
}

interface CategoryContextType {
  categories: Category[];
  addCategory: (category: Omit<Category, 'id'>) => void;
  deleteCategory: (id: string) => void;
  updateCategory: (id: string, updatedCategory: Partial<Omit<Category, 'id'>>) => void;
  loading: boolean;
  error: string | null;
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

  // Fetch categories from API
  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      try {
        const response = await productAPI.getAllCategories();
        if (response.data) {
          // Transform API response to match our Category interface
          const apiCategories = response.data.map((cat: any) => ({
            id: cat._id || cat.id,
            name: cat.name,
            path: `/category/${cat.slug || cat._id || cat.id}`,
            image: cat.image || "https://via.placeholder.com/800x800",
            bannerImage: cat.bannerImage || "https://via.placeholder.com/1470x600"
          }));
          setCategories(apiCategories);
          setError(null);
        }
      } catch (err) {
        console.error("Error fetching categories from API:", err);
        setError("Failed to load categories");
        
        // Use fallback categories if API fails
        setCategories(fallbackCategories);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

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
          bannerImage: category.bannerImage
        };
        
        setCategories(prev => [...prev, newCategory]);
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
    error
  };

  return (
    <CategoryContext.Provider value={value}>
      {children}
    </CategoryContext.Provider>
  );
};
