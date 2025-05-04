/**
 * Simple wrapper to import and re-export API services to avoid TypeScript import issues
 */

// Import from apiService.js
import api from '../api/apiService.js';
import { 
  userAPI, 
  adminRequestAPI, 
  productAPI, 
  orderAPI,
  wishlistAPI,
  notificationAPI,
  addressAPI,
  panCardAPI,
  transactionAPI
} from '../api/apiService.js';

// Export a services object that can be destructured
const apiServices = {
  api,
  userAPI,
  adminRequestAPI,
  productAPI,
  orderAPI,
  wishlistAPI,
  notificationAPI,
  addressAPI,
  panCardAPI,
  transactionAPI
};

export default apiServices; 