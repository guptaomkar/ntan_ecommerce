import api from './apiService';

// Cart API service
export const cartAPI = {
  // Get user's cart
  getUserCart: () => {
    console.log('Getting user cart');
    return api.get('/cart');
  },
    
  // Add item to cart
  addToCart: (productId, quantity = 1, color, size, variant) => {
    console.log('Adding to cart:', { productId, quantity, color, size, variant });
    return api.post('/cart', { productId, quantity, color, size, variant });
  },
    
  // Update cart item quantity
  updateQuantity: (itemId, quantity) => {
    console.log('Updating cart item quantity:', { itemId, quantity });
    return api.put(`/cart/${itemId}`, { quantity });
  },
    
  // Remove item from cart
  removeFromCart: (itemId) => {
    console.log('Removing item from cart:', { itemId });
    return api.delete(`/cart/${itemId}`);
  },
    
  // Clear cart
  clearCart: () => {
    console.log('Clearing cart');
    return api.delete('/cart');
  },
    
  // Process checkout
  checkout: (shippingAddress, paymentMethod) => {
    console.log('Processing checkout');
    return api.post('/cart/checkout', { shippingAddress, paymentMethod });
  },
};

export default cartAPI;