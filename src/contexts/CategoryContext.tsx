import React, { createContext, useContext, useState, useEffect } from 'react';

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
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const useCategories = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
};

const initialCategories: Category[] = [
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

  // Function to ensure all categories have unique IDs
  const ensureUniqueIds = (cats: Category[]): Category[] => {
    const seenIds = new Set<string>();
    const fixedCategories = cats.map(cat => {
      // If this ID is already seen or doesn't exist, generate a new unique ID
      if (!cat.id || seenIds.has(cat.id)) {
        const timestamp = new Date().getTime() + Math.floor(Math.random() * 1000);
        const newId = `${cat.name.toLowerCase().replace(/\s+/g, '-')}-${timestamp}`;
        console.log(`Fixed duplicate category ID: ${cat.id || 'missing'} -> ${newId}`);
        return { ...cat, id: newId };
      }
      
      seenIds.add(cat.id);
      return cat;
    });
    
    return fixedCategories;
  };

  useEffect(() => {
    const storedCategories = localStorage.getItem('categories');
    if (storedCategories) {
      try {
        const parsedCategories = JSON.parse(storedCategories);
        // Ensure all categories have unique IDs
        const uniqueCategories = ensureUniqueIds(parsedCategories);
        
        // Only update localStorage if we fixed some categories
        if (JSON.stringify(uniqueCategories) !== storedCategories) {
          console.log("Fixed duplicate category IDs in localStorage");
          localStorage.setItem('categories', JSON.stringify(uniqueCategories));
        }
        
        setCategories(uniqueCategories);
      } catch (error) {
        console.error("Error parsing categories from localStorage:", error);
        setCategories(initialCategories);
        localStorage.setItem('categories', JSON.stringify(initialCategories));
      }
    } else {
      setCategories(initialCategories);
      localStorage.setItem('categories', JSON.stringify(initialCategories));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!loading) {
      localStorage.setItem('categories', JSON.stringify(categories));
    }
  }, [categories, loading]);

  const addCategory = (category: Omit<Category, 'id'>) => {
    // Generate a unique ID by combining the name with a timestamp
    const timestamp = new Date().getTime();
    const newCategory: Category = {
      ...category,
      id: `${category.name.toLowerCase().replace(/\s+/g, '-')}-${timestamp}`
    };
    
    // Log the new category for debugging
    console.log("Adding new category with ID:", newCategory.id);
    
    setCategories(prev => [...prev, newCategory]);
  };

  const deleteCategory = (id: string) => {
    setCategories(prev => prev.filter(category => category.id !== id));
  };

  const updateCategory = (id: string, updatedCategory: Partial<Omit<Category, 'id'>>) => {
    setCategories(prev => 
      prev.map(category => 
        category.id === id 
          ? { ...category, ...updatedCategory } 
          : category
      )
    );
  };

  const value = {
    categories,
    addCategory,
    deleteCategory,
    updateCategory,
    loading
  };

  return (
    <CategoryContext.Provider value={value}>
      {children}
    </CategoryContext.Provider>
  );
};
