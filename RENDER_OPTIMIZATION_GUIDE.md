# RENDER OPTIMIZATION GUIDE

This document addresses specific deployment issues faced on the Render platform.

## Issues Addressed

1. **NPM Registry Connection Error**
   - 503 Service Unavailable errors during package installation
   - Connection timeouts to npm registry

2. **Memory Limit Exceeded**
   - Application exceeding memory limits on free tier
   - Unexpected restarts during build and runtime

## Solutions Implemented

### 1. NPM Registry Optimization

#### Added Custom .npmrc File
- Increased timeout settings
- Added retry mechanisms
- Added fallback registry for Radix UI components
- Disabled strict SSL for better compatibility

#### Updated Build Command
- Added npm config settings directly in the render.yaml file
- Increased timeouts and retry attempts

### 2. Memory Usage Optimization

#### Build Process Optimization
- Limited Node.js memory usage during build
- Set explicit `--max-old-space-size` flag to keep within limits
- Used more efficient build commands

#### Runtime Optimization
- Added memory monitoring to server.js
- Implemented optional garbage collection triggering
- Added memory usage logging for better visibility

#### Updated Start Command
- Used `--optimize-for-size` flag for better memory efficiency
- Limited max old space size to 512MB to stay within free tier limits

## Monitoring and Maintenance

1. **Monitoring Memory Usage**
   - The server now logs memory usage every minute
   - Warnings are logged when approaching memory limits

2. **Registry Connectivity**
   - Custom NPM retry settings help with temporary registry outages
   - Fallback registry for critical packages

## Next Steps

If you continue to face memory issues after these optimizations:

1. Consider upgrading to a paid Render tier with higher memory limits
2. Further optimize your application code to reduce memory usage
3. Implement load shedding or queuing for better resource management
4. Consider splitting the application into smaller services

## Additional Resources

- [Render Memory Limits Documentation](https://render.com/docs/free#free-web-services)
- [Node.js Memory Management](https://nodejs.org/api/cli.html#--max-old-space-sizesize-in-megabytes)
- [NPM Registry Configuration](https://docs.npmjs.com/cli/v9/using-npm/config)
