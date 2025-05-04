/**
 * TypeScript helper file to provide type definitions for API services
 */

// Import the API service default export and named exports
import apiDefault, { 
  userAPI as userAPIOriginal,
  adminRequestAPI as adminRequestAPIOriginal,
  productAPI,
  orderAPI,
  wishlistAPI,
  notificationAPI,
  addressAPI,
  panCardAPI,
  transactionAPI
} from './apiService.js';

// Re-export with TypeScript types
export const api = apiDefault;
export const userAPI = userAPIOriginal;
export const adminRequestAPI = adminRequestAPIOriginal;

export {
  productAPI,
  orderAPI,
  wishlistAPI,
  notificationAPI,
  addressAPI,
  panCardAPI,
  transactionAPI
};

export default api; 