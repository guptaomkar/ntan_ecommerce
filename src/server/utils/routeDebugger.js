// Debug router paths
import express from 'express';

/**
 * Utility function to log all registered routes in an Express application
 * This helps debug route registration issues
 */
export const logRoutes = (app) => {
  console.log('===== REGISTERED ROUTES =====');
  const routes = [];
  
  // Function to collect route details
  function collectRoutePaths(stack, basePath = '') {
    stack.forEach(layer => {
      if (layer.route) {
        // Routes registered directly on the app
        const methods = Object.keys(layer.route.methods)
          .filter(method => layer.route.methods[method])
          .join(', ').toUpperCase();
        
        routes.push({
          path: basePath + layer.route.path,
          methods,
          middleware: layer.route.stack.length
        });
      } else if (layer.name === 'router' && layer.handle.stack) {
        // Routes registered via router
        const routerPath = layer.regexp.toString().includes('^\\/') 
          ? layer.regexp.toString().replace(/^\^\\\//, '/').replace(/\\\/?(?=\$)/, '')
          : '';
        
        collectRoutePaths(layer.handle.stack, basePath + routerPath);
      }
    });
  }
  
  collectRoutePaths(app._router.stack);

  // Sort and print routes
  routes
    .sort((a, b) => a.path.localeCompare(b.path))
    .forEach(route => {
      console.log(`[${route.methods}] ${route.path} (${route.middleware} middleware)`);
    });
  
  console.log(`Total routes: ${routes.length}`);
  console.log('============================');
};

export default logRoutes;
