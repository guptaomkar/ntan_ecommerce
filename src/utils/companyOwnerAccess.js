/**
 * Utility functions for hardcoded company owner access
 * This provides a way to access the company dashboard regardless of database state
 */

// Get credentials from environment variables with fallbacks for backward compatibility
export const COMPANY_OWNER_EMAIL = import.meta.env.VITE_COMPANY_OWNER_EMAIL || 'owner@company.com';
export const COMPANY_OWNER_PASSWORD = import.meta.env.VITE_COMPANY_OWNER_PASSWORD || 'company123';

// Company owner ID - MUST match the server-side implementation
export const COMPANY_OWNER_ID = 'company-owner-id-12345';

// JWT Secret (must match server's secret - in production this would be handled more securely)
const JWT_SECRET = import.meta.env.VITE_JWT_SECRET || 'your_jwt_secret';
const REFRESH_TOKEN_SECRET = import.meta.env.VITE_REFRESH_TOKEN_SECRET || 'your_refresh_token_secret';

/**
 * Check if credentials match the hardcoded company owner
 */
export const isCompanyOwnerCredentials = (email, password) => {
  return email === COMPANY_OWNER_EMAIL && password === COMPANY_OWNER_PASSWORD;
};

/**
 * Generate a proper JWT token (simplified version for frontend use)
 */
const generateJWT = (id, secret, expiresIn = '1d') => {
  // In a real implementation, we would use a JWT library
  // This is a placeholder that creates a token-like string that the server would recognize
  // In production, you'd use a proper JWT library or call an API endpoint to get a token
  
  // Create a base64-encoded header
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  
  // Create a base64-encoded payload
  const payload = btoa(JSON.stringify({
    id: id,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 1 day
  }));
  
  // In a real implementation, we'd create a proper signature
  // This is just a placeholder
  const signature = btoa(id + secret);
  
  // Join all parts with dots to create a JWT-like token
  return `${header}.${payload}.${signature}`;
};

/**
 * Create a hardcoded company owner session with JWT-like tokens
 */
export const createCompanyOwnerSession = () => {
  // Use the constant company owner ID
  const ownerId = COMPANY_OWNER_ID;
  
  // Generate token-like strings (in production, these would be real JWTs)
  const accessToken = generateJWT(ownerId, JWT_SECRET, '1d');
  const refreshToken = generateJWT(ownerId, REFRESH_TOKEN_SECRET, '30d');
  
  // Create hardcoded company owner object
  const companyOwner = {
    _id: ownerId,
    name: 'Company Owner',
    email: COMPANY_OWNER_EMAIL,
    isAdmin: true,
    isCompany: true,
    accessToken,
    refreshToken
  };
  
  // Create expiration date (24 hours from now)
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  
  // Create session object
  const session = {
    user: companyOwner,
    expiresAt
  };
  
  return { companyOwner, session };
};

/**
 * Store the company owner session in browser storage
 */
export const storeCompanyOwnerSession = () => {
  const { companyOwner, session } = createCompanyOwnerSession();
  
  // Store in localStorage for persistence
  localStorage.setItem('userSession', JSON.stringify(session));
  localStorage.setItem('userInfo', JSON.stringify(companyOwner));
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('userName', companyOwner.name);
  localStorage.setItem('userEmail', companyOwner.email);
  localStorage.setItem('isAdmin', 'true');
  localStorage.setItem('isCompany', 'true');
  localStorage.setItem('userRole', 'companyOwner');
  
  return companyOwner;
};

/**
 * Check if current user is the hardcoded company owner
 */
export const isCompanyOwnerLoggedIn = () => {
  const userEmail = localStorage.getItem('userEmail');
  const userRole = localStorage.getItem('userRole');
  return userEmail === COMPANY_OWNER_EMAIL || userRole === 'companyOwner';
};

/**
 * Bypass login process with hardcoded company owner credentials
 * Returns true if credentials match company owner, false otherwise
 */
export const bypassLoginWithCompanyOwner = (email, password) => {
  if (isCompanyOwnerCredentials(email, password)) {
    storeCompanyOwnerSession();
    return true;
  }
  return false;
};

/**
 * Enable company owner login by hijacking form submission
 * This can be called on component mount to enable direct login with hardcoded credentials
 */
export const enableCompanyOwnerLogin = () => {
  // Add event listener for form submissions to detect company owner login
  document.addEventListener('submit', (e) => {
    // Find form inputs (this is a simple heuristic, might need adjustment)
    const form = e.target;
    const emailInput = form.querySelector('input[type="email"], input[name="email"]');
    const passwordInput = form.querySelector('input[type="password"]');
    
    if (emailInput && passwordInput) {
      const email = emailInput.value;
      const password = passwordInput.value;
      
      // Check if credentials match company owner
      if (isCompanyOwnerCredentials(email, password)) {
        console.log('Company owner login detected, bypassing server authentication');
        
        // Prevent normal form submission
        e.preventDefault();
        
        // Store company owner session
        storeCompanyOwnerSession();
        
        // Redirect to company dashboard
        window.location.href = '/company';
      }
    }
  });
};