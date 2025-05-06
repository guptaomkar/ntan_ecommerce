import { User } from '@/types/user';

// Constants for hardcoded company owner access
export const COMPANY_OWNER_EMAIL = 'owner@company.com';
export const COMPANY_OWNER_PASSWORD = 'company123';

/**
 * Create a hardcoded company owner user object that can be used
 * when the database is unavailable or has been reset
 */
export const createHardcodedCompanyOwner = (): User => {
  return {
    _id: 'company-owner-hardcoded-id',
    name: 'Company Owner',
    email: COMPANY_OWNER_EMAIL,
    isAdmin: true,
    isCompany: true,
    accessToken: 'hardcoded-token', // Not used for actual authentication
    refreshToken: 'hardcoded-refresh-token'
  };
};

/**
 * Check if credentials match the hardcoded company owner
 */
export const isCompanyOwnerCredentials = (email: string, password: string): boolean => {
  return email === COMPANY_OWNER_EMAIL && password === COMPANY_OWNER_PASSWORD;
};

/**
 * Store the hardcoded company owner in localStorage
 */
export const storeHardcodedOwnerSession = (expirationHours = 24) => {
  const hardcodedOwner = createHardcodedCompanyOwner();
  
  // Create session with expiration time
  const expiresAt = new Date(Date.now() + expirationHours * 60 * 60 * 1000).toISOString();
  const session = {
    user: hardcodedOwner,
    expiresAt
  };
  
  // Store in localStorage in multiple formats for maximum compatibility
  localStorage.setItem('userSession', JSON.stringify(session));
  localStorage.setItem('userInfo', JSON.stringify(hardcodedOwner));
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userName', hardcodedOwner.name);
  localStorage.setItem('userEmail', hardcodedOwner.email);
  localStorage.setItem('isAdmin', 'true');
  localStorage.setItem('isCompany', 'true');
  
  return hardcodedOwner;
};

/**
 * Check if the currently logged in user is the hardcoded company owner
 */
export const isHardcodedOwnerLoggedIn = (): boolean => {
  const userEmail = localStorage.getItem('userEmail');
  return userEmail === COMPANY_OWNER_EMAIL;
};
