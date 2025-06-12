# NTAN App Deployment Guide for Render

This guide covers deploying your NTAN e-commerce application to Render.

## Prerequisites

1. GitHub repository with your code
2. MongoDB Atlas account (for production database)
3. Render account

## Environment Variables Required

Set these environment variables in Render dashboard:

### Required Variables:
- `MONGO_URI`: Your MongoDB Atlas connection string
- `JWT_SECRET`: A secure random string (32+ characters)
- `REFRESH_TOKEN_SECRET`: Another secure random string (different from JWT_SECRET)
- `NODE_ENV`: production

### Optional Variables:
- `PORT`: 10000 (Render default)
- `JWT_EXPIRE`: 1d
- `REFRESH_TOKEN_EXPIRE`: 30d
- `MAX_LOGIN_ATTEMPTS`: 5
- `LOGIN_LOCKOUT_TIME`: 30m
- `COMPANY_OWNER_EMAIL`: owner@company.com
- `COMPANY_OWNER_PASSWORD`: company123

### Third-party Services (Optional):
- `TWILIO_ACCOUNT_SID`: For SMS OTP
- `TWILIO_AUTH_TOKEN`: For SMS OTP
- `TWILIO_PHONE_NUMBER`: For SMS OTP
- `TWILIO_VERIFY_SID`: For SMS OTP
- `PHONEPE_MERCHANT_ID`: For payment processing
- `PHONEPE_SALT_KEY`: For payment processing
- `PHONEPE_SALT_INDEX`: 1

## Deployment Steps

1. **Setup MongoDB Atlas:**
   - Create a cluster on MongoDB Atlas
   - Create a database user
   - Whitelist Render IPs (or use 0.0.0.0/0 for all IPs)
   - Get your connection string

2. **Deploy to Render:**
   - Connect your GitHub repository
   - Use the following settings:
     - Build Command: `npm install && npm run build`
     - Start Command: `npm start`
     - Environment: Node
   
3. **Set Environment Variables:**
   - Add all required environment variables in Render dashboard
   - The app will automatically set up the company owner account on first run

4. **Optional Services:**
   - If you don't have Twilio/PhonePe credentials, the app will work with mock services
   - Add real credentials later when ready

## File Changes Made for Render Deployment

- Added `render.yaml` for configuration
- Updated `package.json` with production scripts
- Enhanced error handling for missing environment variables
- Improved MongoDB connection handling
- Added automatic company owner setup

## Security Notes

- Never commit real environment variables to Git
- Use strong, unique secrets for JWT tokens
- Regularly rotate your secrets
- Monitor your application logs in Render dashboard

## Troubleshooting

1. **Build Failures:** Check the build logs in Render dashboard
2. **Database Connection Issues:** Verify your MongoDB Atlas connection string and IP whitelist
3. **Environment Variable Issues:** Double-check all required variables are set
4. **Application Errors:** Check the application logs in Render dashboard

## Post-Deployment

After successful deployment:
1. Test the application functionality
2. Set up monitoring/alerts
3. Configure custom domain (if needed)
4. Set up backups for your database
