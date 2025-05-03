import api from './apiService';

// Cart API service
export const cartAPI = {
  // Get user's cart
  getUserCart: () => 
    api.get('/cart'),
    
  // Add item to cart
  addToCart: (productId, quantity = 1, color, size, variant) => 
    api.post('/cart', { productId, quantity, color, size, variant }),
    
  // Update cart item quantity
  updateQuantity: (itemId, quantity) => 
    api.put(`/cart/${itemId}`, { quantity }),
    
  // Remove item from cart
  removeFromCart: (productId) => 
    api.delete(`/cart/${productId}`),
    
  // Clear cart
  clearCart: () => 
    api.delete('/cart'),
    
  // Process checkout
  checkout: (shippingAddress, paymentMethod) => 
    api.post('/cart/checkout', { shippingAddress, paymentMethod }),
};

export default cartAPI;