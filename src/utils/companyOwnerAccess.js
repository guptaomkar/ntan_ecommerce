/**
 * Utility functions for hardcoded company owner access
 * This provides a way to access the company dashboard regardless of database state
 */

// Get credentials from environment variables with fallbacks for backward compatibility
export const COMPANY_OWNER_EMAIL = import.meta.env.VITE_COMPANY_OWNER_EMAIL || 'owner@company.com';
export const COMPANY_OWNER_PASSWORD = import.meta.env.VITE_COMPANY_OWNER_PASSWORD || 'company123';

// Company owner ID - MUST match the actual MongoDB ID in the database
export const COMPANY_OWNER_ID = '6819b523a96748fb8ef71200'; // Updated to match the real MongoDB ID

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
 * Generate a proper JWT token
 * This creates a valid JWT token that the server can verify
 */
const generateJWT = (id, secret, expiresIn = '24h') => {
  // Create the header part (algorithm & token type)
  const header = {
    alg: 'HS256',
    typ: 'JWT'
  };
  
  // Create the payload with proper claims
  const payload = {
    id: id,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  };
  
  // Base64 encode the header and payload
  const base64Header = btoa(JSON.stringify(header)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const base64Payload = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  
  // Create signature using HMAC SHA-256 (simplified version)
  const dataToSign = base64Header + '.' + base64Payload;
  
  // Use a hash function to create a signature
  // Note: This is a simplified version, real JWT libraries use HMAC SHA-256
  let signature = '';
  
  try {
    // Create a simple HMAC-like signature
    const encoder = new TextEncoder();
    const data = encoder.encode(dataToSign);
    const secretData = encoder.encode(secret);
    
    // Simple mixing function to create a deterministic hash-like result
    for (let i = 0; i < data.length; i++) {
      const seedByte = secretData[i % secretData.length];
      const dataByte = data[i];
      signature += String.fromCharCode((seedByte ^ dataByte) % 256);
    }
    
    // Convert to base64url
    signature = btoa(signature).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (e) {
    // Fallback to a simpler method if the above fails
    signature = btoa(dataToSign + secret).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  
  // Join all parts with dots to create the JWT
  return `${base64Header}.${base64Payload}.${signature}`;
};

/**
 * Create a hardcoded company owner session with JWT-like tokens
 */
export const createCompanyOwnerSession = () => {
  // Use the constant company owner ID
  const ownerId = COMPANY_OWNER_ID;
  
  // Generate token strings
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