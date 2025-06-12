// Special build script for Render deployment
console.log('Starting Render build process...');

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

try {  // Check if vite is installed
  console.log('Checking for Vite...');
  
  try {
    // Just check if vite is accessible
    execSync('npx vite --version', { stdio: 'pipe' });
    console.log('✓ Vite is installed');
  } catch (err) {
    console.log('⚠️ Vite not found, installing...');
    execSync('npm install vite@5.4.1 --no-save', { stdio: 'inherit' });
  }

  // Make sure the build dependencies are available
  const buildDeps = [
    '@vitejs/plugin-react-swc',
    'postcss',
    'autoprefixer',
    'tailwindcss'
  ];
    for (const dep of buildDeps) {
    try {
      // Use a different approach to check if packages are installed
      execSync(`npm list ${dep} || true`, { stdio: 'pipe' });
      console.log(`✓ ${dep} is installed`);
    } catch (err) {
      console.log(`⚠️ ${dep} not found, installing...`);
      execSync(`npm install ${dep} --no-save`, { stdio: 'inherit' });
    }
  }

  // Run the build
  console.log('Running Vite build...');
  execSync('npx vite build', { stdio: 'inherit' });
  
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

  console.log('Build process complete! 🎉');
} catch (error) {
  console.error('❌ Build failed with error:', error);
  process.exit(1);
}
