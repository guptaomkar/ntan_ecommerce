// Centralized authentication configuration
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Find .env file path dynamically
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..', '..');

// Load environment variables from explicit path to ensure consistency
dotenv.config({ path: path.resolve(rootDir, '.env') });

// Set hardcoded fallback secrets (for development only - not for production use)
// These should match the values in your .env file to ensure consistency if env loading fails
const FALLBACK_JWT_SECRET = '4f3eaa4f6c38e98625c7a97b83e1edcf7852b2b1a3e5d8c43fb8547a82c21c39';
const FALLBACK_REFRESH_TOKEN_SECRET = '7a9b4d2c6e8f0321b5d7c9a4f6e3d1b2a8c5b3d9f7e4a2c1b3d5f8e7a6c4d9b';

// Get JWT secrets from environment variables or use fallbacks
const JWT_SECRET = process.env.JWT_SECRET || FALLBACK_JWT_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || FALLBACK_REFRESH_TOKEN_SECRET;

// Log config loading status (helpful for debugging)
console.log(`JWT config loaded: JWT_SECRET=${JWT_SECRET ? '[SECRET LOADED]' : 'MISSING'}`);
console.log(`JWT config loaded: REFRESH_TOKEN_SECRET=${REFRESH_TOKEN_SECRET ? '[SECRET LOADED]' : 'MISSING'}`);

// Configure JWT options
const JWT_CONFIG = {
  secret: JWT_SECRET,
  refreshSecret: REFRESH_TOKEN_SECRET,
  expiresIn: process.env.JWT_EXPIRE || '1d',
  refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRE || '30d'
};

export default JWT_CONFIG;