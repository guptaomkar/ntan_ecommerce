# NTAN App - Render Deployment Instructions

## Prerequisites ✅

Before deploying to Render, ensure you have:

1. **MongoDB Atlas Account** - Set up a cloud database
2. **GitHub Repository** - Code pushed to GitHub
3. **Render Account** - Free tier available

## Step 1: MongoDB Atlas Setup 🗄️

1. Create a MongoDB Atlas account at https://cloud.mongodb.com
2. Create a new cluster (free M0 tier available)
3. Create a database user with username/password
4. **Important**: Add `0.0.0.0/0` to IP Access List (for Render deployment)
5. Get your connection string: `mongodb+srv://username:password@cluster.mongodb.net/database_name`

## Step 2: Environment Variables Configuration 🔧

In your Render dashboard, add these environment variables:

### Required Variables:
```
NODE_ENV=production
PORT=10000
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/database_name
JWT_SECRET=your_secure_jwt_secret_here
REFRESH_TOKEN_SECRET=your_different_refresh_secret_here
JWT_EXPIRE=1d
REFRESH_TOKEN_EXPIRE=30d
MAX_LOGIN_ATTEMPTS=5
LOGIN_LOCKOUT_TIME=30m
COMPANY_OWNER_EMAIL=owner@company.com
COMPANY_OWNER_PASSWORD=secure_password
CLEAR_DATABASE=false
```

### Optional Variables (for SMS/Payment features):
```
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number
TWILIO_VERIFY_SID=your_verify_sid
PHONEPE_MERCHANT_ID=your_merchant_id
PHONEPE_SALT_KEY=your_salt_key
PHONEPE_SALT_INDEX=1
PHONEPE_API_URL=https://api.phonepe.com/apis/hermes
```

## Step 3: Render Deployment Settings ⚙️

When creating your web service on Render:

- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment**: `Node`
- **Plan**: Free (or paid for better performance)

## Step 4: Deploy! 🚀

1. Connect your GitHub repository to Render
2. Configure the environment variables
3. Deploy!

## Post-Deployment Checklist ✅

After deployment:

1. **Test the health endpoint**: `https://your-app.onrender.com/health`
2. **Verify database connection**: Check Render logs
3. **Test user registration/login**
4. **Verify admin panel access** with the company owner credentials

## Troubleshooting 🔧

### Common Issues:

1. **Build Failures**:
   - Check Node.js version compatibility
   - Ensure all dependencies are in package.json

2. **Database Connection Issues**:
   - Verify MongoDB Atlas connection string
   - Check IP whitelist includes 0.0.0.0/0
   - Ensure database user has proper permissions

3. **Environment Variable Issues**:
   - Verify all required variables are set
   - Check for typos in variable names

4. **Static File Serving**:
   - The app is configured to serve React build files in production
   - React router is handled with catch-all route

## Security Notes 🔒

- Never commit `.env` files to Git
- Use strong, unique secrets for JWT tokens
- Regularly rotate your secrets
- Monitor application logs

## Additional Features 🌟

The app includes:
- ✅ Automatic company owner setup on first run
- ✅ MongoDB connection with fallback handling
- ✅ Static file serving for React frontend
- ✅ Health check endpoint for monitoring
- ✅ Production-ready error handling
- ✅ CORS configuration
- ✅ Twilio SMS integration (optional)
- ✅ PhonePe payment integration (optional)

Your app is ready for deployment! 🎉
