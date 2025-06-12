// Centralized authentication configuration
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Find .env file path dynamically
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..', '..');

// Define possible .env file paths
const standardEnvPath = path.resolve(rootDir, '.env');
const alternateEnvPath = path.resolve(rootDir, 'cUsersHimanDownloadsContract---------------------------------depc_w_f.env');

// Check which .env file exists and load it
let envPath = standardEnvPath;
if (!fs.existsSync(standardEnvPath) && fs.existsSync(alternateEnvPath)) {
  console.log('Using alternate .env file path');
  envPath = alternateEnvPath;
}

// Load environment variables from the detected path
dotenv.config({ path: envPath });

// Set hardcoded fallback secrets (for development only - not for production use)
// These should match the values in your .env file to ensure consistency if env loading fails
const FALLBACK_JWT_SECRET = '4f3eaa4f6c38e98625c7a97b83e1edcf7852b2b1a3e5d8c43fb8547a82c21c39';
const FALLBACK_REFRESH_TOKEN_SECRET = '7a9b4d2c6e8f0321b5d7c9a4f6e3d1b2a8c5b3d9f7e4a2c1b3d5f8e7a6c4d9b';

// Get JWT secrets from environment variables or use fallbacks
// In production, environment variables should always be set
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? null : FALLBACK_JWT_SECRET);
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || (process.env.NODE_ENV === 'production' ? null : FALLBACK_REFRESH_TOKEN_SECRET);

// Validate required secrets in production
if (process.env.NODE_ENV === 'production' && (!JWT_SECRET || !REFRESH_TOKEN_SECRET)) {
  console.error('FATAL ERROR: JWT_SECRET and REFRESH_TOKEN_SECRET must be set in production');
  process.exit(1);
}

// Log config loading status (helpful for debugging)
console.log(`JWT config loaded: JWT_SECRET=${JWT_SECRET ? '[SECRET LOADED]' : 'MISSING'}`);
console.log(`JWT config loaded: REFRESH_TOKEN_SECRET=${REFRESH_TOKEN_SECRET ? '[SECRET LOADED]' : 'MISSING'}`);
console.log(`Twilio config status: TWILIO_ACCOUNT_SID=${process.env.TWILIO_ACCOUNT_SID ? '[LOADED]' : 'MISSING'}`);

// Configure JWT options
const JWT_CONFIG = {
  secret: JWT_SECRET,
  refreshSecret: REFRESH_TOKEN_SECRET,
  expiresIn: process.env.JWT_EXPIRE || '1d',
  refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRE || '30d'
};

export default JWT_CONFIG;