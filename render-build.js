// Special build script for Render deployment
console.log('Starting Render build process...');

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Ensure we're using __dirname correctly in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Current working directory:', process.cwd());
console.log('Script directory:', __dirname);

try {    // Check if vite is installed and available
  console.log('Checking for Vite...');
  
  try {
    // Just check if vite is accessible
    execSync('npx vite --version', { stdio: 'pipe' });
    console.log('✓ Vite is installed and accessible');
  } catch (err) {
    console.log('⚠️ Vite not found or not accessible, installing explicitly...');
    execSync('npm install vite@5.4.1 @vitejs/plugin-react-swc postcss autoprefixer tailwindcss --no-save', { stdio: 'inherit' });
  }
  // Make sure the build dependencies are available
  const buildDeps = [
    '@vitejs/plugin-react-swc',
    'postcss',
    'autoprefixer',
    'tailwindcss'
  ];

  console.log('Ensuring all build dependencies are installed...');
  
  // Install all dependencies at once to avoid individual package resolution issues
  execSync('npm install --no-save ' + buildDeps.join(' '), { 
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development' }
  });
  
  console.log('✓ All build dependencies installed');
  // Create minimal vite.config.js if it doesn't exist or has issues
  const viteConfigPath = path.join(__dirname, 'vite.config.js');
  const fallbackConfig = `
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
  }
});
`;
  try {    // Run the build with explicit npx path and extra parameters
    console.log('Running Vite build with extra safety measures and memory optimizations...');
    // Set Node.js memory limit explicitly to avoid out-of-memory issues
    const maxOldSpaceSize = 512; // Limit to 512MB to stay within free tier constraints
    
    // Use platform-agnostic way to set NODE_ENV for Windows compatibility on local dev
    // but this maintains the direct environment variable setting for Linux (Render) too
    execSync(`node --max-old-space-size=${maxOldSpaceSize} ./node_modules/.bin/vite build --emptyOutDir`, { 
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'production' }
    });
    
    // Verify the build output
    const distDir = path.join(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      console.log('✓ Build completed successfully! Dist directory created.');
      const files = fs.readdirSync(distDir);
      console.log(`Files in dist: ${files.join(', ')}`);
    } else {
      console.error('❌ Build failed! No dist directory found.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Build command failed, attempting fallback approach...');
    
    // Create fallback vite config
    fs.writeFileSync(viteConfigPath + '.fallback.js', fallbackConfig, 'utf8');
    
    // Try with fallback config
    try {
      execSync('npx --no-install vite build --config vite.config.js.fallback.js', { 
        stdio: 'inherit',
        env: { ...process.env, NODE_ENV: 'production' }
      });
      
      const distDir = path.join(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        console.log('✓ Build completed with fallback config! Dist directory created.');
      } else {
        console.error('❌ Build failed with fallback config! No dist directory found.');
        process.exit(1);
      }
    } catch (fallbackError) {
      console.error('❌ All build attempts failed:', fallbackError);
      process.exit(1);
    }
  }

  console.log('Build process complete! 🎉');
} catch (error) {
  console.error('❌ Build failed with error:', error);
  process.exit(1);
}
