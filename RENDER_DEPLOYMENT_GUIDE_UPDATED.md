# NTAN E-commerce Deployment Guide

This is a comprehensive guide for deploying the NTAN e-commerce application to Render.

## Deployment Checklist

1. ✅ **Project Structure**
   - Frontend and backend are integrated into a single application
   - Frontend built with Vite, React, and Tailwind CSS
   - Backend built with Express, MongoDB, and Node.js

2. ✅ **Build Process**
   - Custom `render-build.js` script handles all build steps
   - Builds the React frontend application
   - Sets up necessary environment variables
   - Installs required dependencies

3. ✅ **Start Process**
   - Uses `npm start` to run the Express server
   - Server serves the built frontend files in production mode

4. ✅ **Environment Variables**
   - All required environment variables are defined in `render.yaml`
   - Sensitive values are marked with `sync: false` for manual configuration
   - Non-sensitive values have defaults set

## Fixed Issues

### Build Issues
- Fixed `vite: not found` by adding build dependencies to regular dependencies
- Enhanced `render-build.js` to handle missing dependencies
- Made build commands platform-agnostic for better compatibility

### Runtime Issues
- Fixed Express route handler from `/*` to `*` to solve path-to-regexp error
- Ensured Express version compatibility (using 4.18.2)
- Fixed mongoose reference error in server startup

## Deployment Steps

### 1. Repository Setup
- Push the complete codebase to GitHub or another Git provider
- Ensure all fixes are included in the repository

### 2. Render Setup
- Create a new Web Service in Render
- Connect to your Git repository
- Choose the "Node" environment
- Set the build command to: `npm install && npm run build:render && npm run postbuild`
- Set the start command to: `npm start`

### 3. Environment Variables
- All required environment variables are defined in `render.yaml`
- For sensitive values (marked with `sync: false`), manually add them in the Render dashboard
- Critical variables include:
  - `MONGO_URI`: Your MongoDB connection string
  - `JWT_SECRET`: Secret for JWT authentication
  - `REFRESH_TOKEN_SECRET`: Secret for refresh tokens

### 4. Deploy
- Click "Create Web Service" to deploy
- Monitor the build and deployment logs for any issues

## Troubleshooting

If you encounter issues during deployment:

1. **Build Failures**
   - Check the build logs for specific error messages
   - Verify all build dependencies are available
   - Ensure `render-build.js` is properly configured

2. **Runtime Errors**
   - Check that all environment variables are set correctly
   - Verify MongoDB connection string is valid
   - Check server logs for specific error messages

3. **Frontend Issues**
   - Ensure the frontend is properly built in the `dist` directory
   - Verify the Express server is serving static files correctly
   - Check browser console for client-side errors

## Maintenance

1. **Updating the Application**
   - Push changes to the connected Git repository
   - Render will automatically rebuild and deploy
   - Monitor deployment logs for any issues

2. **Scaling**
   - Upgrade to a paid Render plan for more resources if needed
   - Consider database scaling for increased load

3. **Monitoring**
   - Use the Render dashboard to monitor performance
   - Set up alerts for downtime or errors
