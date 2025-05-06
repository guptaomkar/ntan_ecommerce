/**
 * Company Owner Authentication Bypass Middleware
 * This middleware allows the hardcoded company owner to access protected routes
 * even when the database is empty or when the company owner record doesn't exist
 */

// Constants (must match the frontend implementation)
const COMPANY_OWNER_ID = '6819b523a96748fb8ef71200'; // Updated to match the real MongoDB ID
const COMPANY_OWNER_EMAIL = process.env.COMPANY_OWNER_EMAIL || 'owner@company.com';

// Simple function to check if a token is from company owner
const isCompanyOwnerToken = (token) => {
  try {
    // Try to decode (not verify) the token
    const base64Payload = token.split('.')[1];
    const payload = JSON.parse(Buffer.from(base64Payload, 'base64').toString('utf8'));
    
    // Check if the id is the company owner id
    return payload && payload.id === COMPANY_OWNER_ID;
  } catch (error) {
    // If there's an error decoding, it's not valid
    return false;
  }
};

/**
 * Middleware to bypass authentication for company owner
 */
export const companyOwnerBypass = (req, res, next) => {
  // Check if the request contains the company owner header
  const isCompanyOwnerHeader = req.headers['x-company-owner'] === 'true';
  
  // Check if the request has user email in headers
  const emailHeader = req.headers['user-email'];
  const isCompanyOwnerEmail = emailHeader === COMPANY_OWNER_EMAIL;
  
  // Check if the request has authorization header with company owner token pattern
  const authHeader = req.headers.authorization;
  let hasCompanyOwnerToken = false;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    hasCompanyOwnerToken = isCompanyOwnerToken(token);
  }
  
  // If any condition is true, consider this a company owner request
  if (isCompanyOwnerHeader || isCompanyOwnerEmail || hasCompanyOwnerToken) {
    console.log('Detected company owner request - bypassing normal authentication');
    
    // Set user object with company owner privileges
    req.user = {
      _id: COMPANY_OWNER_ID,
      email: COMPANY_OWNER_EMAIL,
      name: 'Company Owner',
      isAdmin: true,
      isCompany: true
    };
    
    // Add company owner header for other middleware
    req.headers['x-company-owner'] = 'true';
    
    return next();
  }
  
  // Not a company owner request, continue with normal flow
  return next();
};

// Middleware to allow only company owner
export const onlyCompanyOwner = (req, res, next) => {
  if (req.user && req.user._id === COMPANY_OWNER_ID) {
    return next();
  }
  
  // Only company owners have isAdmin=true AND isCompany=true
  if (req.user && req.user.isAdmin && req.user.isCompany) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a company owner' });
  }
};

export default { companyOwnerBypass, onlyCompanyOwner }; 