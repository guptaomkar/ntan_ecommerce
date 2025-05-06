/**
 * Company Owner Authentication Bypass Middleware
 * This middleware allows the hardcoded company owner to access protected routes
 * even when the database is empty or when the company owner record doesn't exist
 */

// Constants (must match the frontend implementation)
const COMPANY_OWNER_ID = 'company-owner-id-12345';
const COMPANY_OWNER_EMAIL = process.env.COMPANY_OWNER_EMAIL || 'owner@company.com';

/**
 * Middleware to bypass authentication for company owner
 */
export const companyOwnerBypass = (req, res, next) => {
  // Check if the request contains the company owner header
  const isCompanyOwnerHeader = req.headers['x-company-owner'] === 'true';
  
  // Check if the request has authorization header with company owner token pattern
  const authHeader = req.headers.authorization;
  const hasCompanyOwnerToken = authHeader && authHeader.startsWith('Bearer ') && 
                              authHeader.includes(COMPANY_OWNER_ID);
  
  // If either condition is true, consider this a company owner request
  if (isCompanyOwnerHeader || hasCompanyOwnerToken) {
    console.log('Detected company owner request - bypassing normal authentication');
    
    // Set user object with company owner privileges
    req.user = {
      _id: COMPANY_OWNER_ID,
      email: COMPANY_OWNER_EMAIL,
      name: 'Company Owner',
      isAdmin: true,
      isCompany: true
    };
    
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