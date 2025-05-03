// IMPORTANT: Single source of truth for JWT secrets
// This file ensures that ALL token generation and verification use the exact same secrets

// Hard-coded secrets from your .env file
const JWT_SECRETS = {
  // Primary token secret - MUST match what's in your .env file
  ACCESS_TOKEN_SECRET: '4f3eaa4f6c38e98625c7a97b83e1edcf7852b2b1a3e5d8c43fb8547a82c21c39',
  
  // Refresh token secret - MUST match what's in your .env file
  REFRESH_TOKEN_SECRET: '7a9b4d2c6e8f0321b5d7c9a4f6e3d1b2a8c5b3d9f7e4a2c1b3d5f8e7a6c4d9b',
  
  // Token expiration settings
  ACCESS_TOKEN_EXPIRE: '1d',
  REFRESH_TOKEN_EXPIRE: '30d'
};

console.log('🔐 JWT secrets loaded from tokens.js - using hard-coded values');

export default JWT_SECRETS;