import axios from 'axios';

// Create an axios instance with default config
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token in requests
api.interceptors.request.use(
  (config) => {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      const parsedUserInfo = JSON.parse(userInfo);
      if (parsedUserInfo.token) {
        config.headers.Authorization = `Bearer ${parsedUserInfo.token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// User API Services
export const userAPI = {
  // User registration
  register: (name, email, password) => 
    api.post('/users', { name, email, password }),

  // User login
  login: (email, password) => 
    api.post('/users/login', { email, password }),
    
  // Get user profile
  getProfile: () => 
    api.get('/users/profile'),
    
  // Update user profile
  updateProfile: (userData) => 
    api.put('/users/profile', userData),
    
  // Convert user to admin (admin only)
  convertToAdmin: (userId) => 
    api.put(`/users/convert-to-admin/${userId}`),
    
  // Get all users (admin only)
  getUsers: (page = 1, pageSize = 10) => 
    api.get(`/users?page=${page}&pageSize=${pageSize}`),
    
  // Delete user (admin only)
  deleteUser: (userId) => 
    api.delete(`/users/${userId}`),
};

// Product API Services
export const productAPI = {
  // Get all products with filtering and pagination
  getProducts: (keyword = '', category = '', page = 1, pageSize = 10) => {
    let url = `/products?page=${page}&pageSize=${pageSize}`;
    if (keyword) url += `&keyword=${keyword}`;
    if (category) url += `&category=${category}`;
    return api.get(url);
  },

  // Get product by ID
  getProductById: (productId) => 
    api.get(`/products/${productId}`),
    
  // Create product (admin/company only)
  createProduct: (productData) => 
    api.post('/products', productData),
    
  // Update product (admin/company only)
  updateProduct: (productId, productData) => 
    api.put(`/products/${productId}`, productData),
    
  // Delete product (admin/company only)
  deleteProduct: (productId) => 
    api.delete(`/products/${productId}`),
    
  // Create product review
  createProductReview: (productId, reviewData) => 
    api.post(`/products/${productId}/reviews`, reviewData),
    
  // Get top rated products
  getTopProducts: (count = 5) => 
    api.get(`/products/top/${count}`),
    
  // Get products by category
  getProductsByCategory: (category, page = 1, pageSize = 10) => 
    api.get(`/products/category/${category}?page=${page}&pageSize=${pageSize}`),
    
  // Get all categories
  getAllCategories: () => 
    api.get('/products/categories/all'),
};

// Order API Services
export const orderAPI = {
  // Create new order
  createOrder: (orderData) => 
    api.post('/orders', orderData),
    
  // Get order by ID
  getOrderById: (orderId) => 
    api.get(`/orders/${orderId}`),
    
  // Update order to paid
  updateOrderToPaid: (orderId, paymentResult) => 
    api.put(`/orders/${orderId}/pay`, paymentResult),
    
  // Update order status (admin only)
  updateOrderStatus: (orderId, status) => 
    api.put(`/orders/${orderId}/status`, { status }),
    
  // Get logged in user orders
  getMyOrders: () => 
    api.get('/orders/user/myorders'),
    
  // Get all orders (admin only)
  getAllOrders: (page = 1, pageSize = 10) => 
    api.get(`/orders?page=${page}&pageSize=${pageSize}`),
};

// Wishlist API Services
export const wishlistAPI = {
  // Get user wishlist
  getWishlist: () => 
    api.get('/wishlist'),
    
  // Add product to wishlist
  addToWishlist: (productId) => 
    api.post('/wishlist', { productId }),
    
  // Remove product from wishlist
  removeFromWishlist: (productId) => 
    api.delete(`/wishlist/${productId}`),
};

// Notification API Services
export const notificationAPI = {
  // Get user notifications
  getNotifications: () => 
    api.get('/notifications'),
    
  // Mark notification as read
  markAsRead: (notificationId) => 
    api.put(`/notifications/${notificationId}/read`),
    
  // Mark all notifications as read
  markAllAsRead: () => 
    api.put('/notifications/read-all'),
    
  // Delete notification
  deleteNotification: (notificationId) => 
    api.delete(`/notifications/${notificationId}`),
};

export default api;