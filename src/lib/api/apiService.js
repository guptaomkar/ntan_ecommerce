import axios from 'axios';

// Create an axios instance with default config
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Flag to prevent multiple refresh attempts at once
let isRefreshing = false;
// Store for requests that failed due to token expiration
let failedQueue = [];

// Process failed requests queue with new token or error response
const processQueue = (error, token = null) => {
  failedQueue.forEach(promise => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  
  failedQueue = [];
};

// Add request interceptor to include auth token in requests
api.interceptors.request.use(
  (config) => {
    // First try userInfo (original implementation)
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      try {
        const parsedUserInfo = JSON.parse(userInfo);
        if (parsedUserInfo.accessToken) {
          config.headers.Authorization = `Bearer ${parsedUserInfo.accessToken}`;
          return config;
        }
      } catch (error) {
        console.error('Error parsing userInfo:', error);
      }
    }
    
    // If userInfo doesn't have a token, try userSession (as used in CompanyDashboard)
    const userSession = localStorage.getItem('userSession');
    if (userSession) {
      try {
        const parsedUserSession = JSON.parse(userSession);
        if (parsedUserSession.user?.accessToken) {
          config.headers.Authorization = `Bearer ${parsedUserSession.user.accessToken}`;
        }
      } catch (error) {
        console.error('Error parsing userSession:', error);
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // If error is 401 (Unauthorized) and not a retry attempt
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Wait for the token refresh to complete
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return axios(originalRequest);
          })
          .catch(err => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const userInfo = localStorage.getItem('userInfo');
        if (!userInfo) {
          // No refresh token available, redirect to login
          window.location.href = '/login';
          return Promise.reject(error);
        }

        const parsedUserInfo = JSON.parse(userInfo);
        const refreshToken = parsedUserInfo.refreshToken;

        if (!refreshToken) {
          // No refresh token, redirect to login
          window.location.href = '/login';
          return Promise.reject(error);
        }

        // Attempt to refresh the token
        const response = await axios.post('/api/users/refresh-token', { 
          refreshToken 
        });
        
        const { accessToken, refreshToken: newRefreshToken } = response.data;
        
        // Update stored tokens
        parsedUserInfo.accessToken = accessToken;
        parsedUserInfo.refreshToken = newRefreshToken;
        localStorage.setItem('userInfo', JSON.stringify(parsedUserInfo));

        // Update auth header for original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        
        // Process queued requests
        processQueue(null, accessToken);
        
        return axios(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        
        // Clear user data and redirect to login
        localStorage.removeItem('userInfo');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('isAdmin');
        window.location.href = '/login';
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// User API Services
export const userAPI = {
  // User registration
  register: (name, email, password, tempUserId) => 
    api.post('/users', { name, email, password, tempUserId }),

  // Send OTP for phone verification during registration
  sendRegistrationOTP: (phoneNumber) => 
    api.post('/users/send-registration-otp', { phoneNumber }),
    
  // Verify OTP during registration  
  verifyRegistrationOTP: (tempUserId, otp) =>
    api.post('/users/verify-registration-otp', { tempUserId, otp }),
    
  // Send OTP for phone login
  sendLoginOTP: (phoneNumber) =>
    api.post('/users/send-login-otp', { phoneNumber }),

  // Login with OTP
  loginWithOTP: (userId, otp) =>
    api.post('/users/login-with-otp', { userId, otp }),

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
  
  // Refresh access token
  refreshToken: (refreshToken) =>
    api.post('/users/refresh-token', { refreshToken }),

  // Get total user count (admin only)
  getUserCount: () => 
    api.get('/users/count'),
    
  // Update platform charge rate for an admin (company owner only)
  updatePlatformCharge: (userId, platformChargeRate) => 
    api.put(`/users/platform-charge/${userId}`, { platformChargeRate }),
};

// Product API Services
export const productAPI = {  // Get all products with filtering and pagination
  getProducts: (keyword = '', category = '', page = 1, pageSize = 10, seller = '') => {
    let url = `/products?page=${page}&pageSize=${pageSize}`;
    if (keyword && keyword.trim()) url += `&keyword=${encodeURIComponent(keyword.trim())}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
    if (seller) url += `&seller=${encodeURIComponent(seller)}`;
    return api.get(url);
  },

  // Get products created by the authenticated user
  getMyProducts: (keyword = '', category = '', page = 1, pageSize = 10) => {
    let url = `/products/my-products?page=${page}&pageSize=${pageSize}`;
    if (keyword && keyword.trim()) url += `&keyword=${encodeURIComponent(keyword.trim())}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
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
    
  // Create category (admin/company only)
  createCategory: (categoryData) => 
    api.post('/products/categories', categoryData),
    
  // Update category (admin/company only)
  updateCategory: (categoryId, categoryData) => 
    api.put(`/products/categories/${categoryId}`, categoryData),
    
  // Delete category (admin/company only)
  deleteCategory: (categoryId) => 
    api.delete(`/products/categories/${categoryId}`),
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
  getNotifications: (page = 1, pageSize = 20) => 
    api.get(`/notifications?page=${page}&pageSize=${pageSize}`),
    
  // Create a new notification
  createNotification: (notificationData) =>
    api.post('/notifications', notificationData),
    
  // Mark notification as read
  markAsRead: (notificationId) => 
    api.put(`/notifications/${notificationId}/read`),
    
  // Mark all notifications as read
  markAllAsRead: () => 
    api.put('/notifications/read-all'),
    
  // Delete notification
  deleteNotification: (notificationId) => 
    api.delete(`/notifications/${notificationId}`),
    
  // Get unread notification count
  getUnreadCount: () =>
    api.get('/notifications/unread-count'),
    
  // Get notifications by type
  getNotificationsByType: (type, page = 1, pageSize = 20) =>
    api.get(`/notifications/by-type/${type}?page=${page}&pageSize=${pageSize}`),
    
  // Create order notification (convenience method)
  createOrderNotification: (orderId, status, message) =>
    api.post('/notifications/order', { orderId, status, message })
};

// Admin Request API Services
export const adminRequestAPI = {
  // Create a new admin request
  createRequest: (companyInfo) => 
    api.post('/admin-requests', { companyInfo }),
    
  // Get all admin requests (admin/company only)
  getAllRequests: (status = '', page = 1, pageSize = 10) => {
    let url = `/admin-requests?page=${page}&pageSize=${pageSize}`;
    if (status) url += `&status=${status}`;
    return api.get(url);
  },
    
  // Get user's admin requests
  getMyRequests: () => 
    api.get('/admin-requests/my-requests'),
    
  // Approve admin request (admin/company only)
  approveRequest: (requestId, tag = 'New Seller') => 
    api.put(`/admin-requests/${requestId}/approve`, { tag }),
    
  // Reject admin request (admin/company only)
  rejectRequest: (requestId) => 
    api.put(`/admin-requests/${requestId}/reject`),
};

// Address API Services
export const addressAPI = {
  // Get all addresses for logged in user
  getAddresses: () => 
    api.get('/addresses'),
    
  // Create new address
  createAddress: (addressData) => 
    api.post('/addresses', addressData),
    
  // Get address by ID
  getAddressById: (addressId) => 
    api.get(`/addresses/${addressId}`),
    
  // Update address
  updateAddress: (addressId, addressData) => 
    api.put(`/addresses/${addressId}`, addressData),
    
  // Delete address
  deleteAddress: (addressId) => 
    api.delete(`/addresses/${addressId}`),
};

// PAN Card API Services
export const panCardAPI = {
  // Get user's PAN card info
  getPanCard: () => 
    api.get('/pancard'),
    
  // Create or update PAN card info
  createOrUpdatePanCard: (panCardData) => 
    api.post('/pancard', panCardData),
    
  // Admin verify PAN card
  verifyPanCard: (panCardId) => 
    api.put(`/pancard/${panCardId}/verify`),
};

// Transaction API Services
export const transactionAPI = {
  // Get user's transactions
  getUserTransactions: () => 
    api.get('/transactions/my-transactions'),
    
  // Create new transaction
  createTransaction: (transactionData) => 
    api.post('/transactions', transactionData),
    
  // Get transaction by ID
  getTransactionById: (transactionId) => 
    api.get(`/transactions/${transactionId}`),
    
  // Admin get all transactions
  getAllTransactions: () => 
    api.get('/transactions/admin'),
    
  // Get transactions for a specific seller (admin only)
  getSellerTransactions: (sellerId) => {
    // Handle all falsy values properly
    if (!sellerId && sellerId !== '') {
      // Get current admin's transactions
      return api.get('/transactions/seller-transactions');
    }
    
    // Empty string case - get for the current user
    if (sellerId === '') {
      return api.get('/transactions/seller-transactions');
    }
    
    // Use the seller/:sellerId endpoint for a specific seller
    return api.get(`/transactions/seller/${sellerId}`);
  },
    
  // Admin update transaction status
  updateTransactionStatus: (transactionId, status) => 
    api.put(`/transactions/${transactionId}/status`, { status }),
    
  // Get total revenue from all admins (company owner only)
  getTotalRevenue: () =>
    api.get('/transactions/total-revenue'),
};

export default api;