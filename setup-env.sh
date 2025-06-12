#!/bin/bash

# NTAN App - Environment Setup Script for Production
# Run this script to prepare your environment variables for Render deployment

echo "🚀 NTAN App - Production Environment Setup"
echo "=========================================="

echo ""
echo "📋 REQUIRED ENVIRONMENT VARIABLES:"
echo ""

echo "1. DATABASE CONFIGURATION:"
echo "   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/database_name"
echo "   (Get this from MongoDB Atlas)"
echo ""

echo "2. JWT SECRETS (generate secure random strings):"
echo "   JWT_SECRET=$(openssl rand -hex 32)"
echo "   REFRESH_TOKEN_SECRET=$(openssl rand -hex 32)"
echo ""

echo "3. APPLICATION SETTINGS:"
echo "   NODE_ENV=production"
echo "   PORT=10000"
echo "   MAX_LOGIN_ATTEMPTS=5"
echo "   LOGIN_LOCKOUT_TIME=30m"
echo ""

echo "4. COMPANY OWNER (admin account):"
echo "   COMPANY_OWNER_EMAIL=your-email@company.com"
echo "   COMPANY_OWNER_PASSWORD=your-secure-password"
echo "   CLEAR_DATABASE=false"
echo ""

echo "5. OPTIONAL SERVICES:"
echo "   TWILIO_ACCOUNT_SID=your_twilio_sid"
echo "   TWILIO_AUTH_TOKEN=your_twilio_token"
echo "   TWILIO_PHONE_NUMBER=your_twilio_number"
echo "   TWILIO_VERIFY_SID=your_verify_sid"
echo ""
echo "   PHONEPE_MERCHANT_ID=your_phonepe_merchant_id"
echo "   PHONEPE_SALT_KEY=your_phonepe_salt_key"
echo "   PHONEPE_SALT_INDEX=1"
echo "   PHONEPE_API_URL=https://api.phonepe.com/apis/hermes"
echo ""

echo "📝 NEXT STEPS:"
echo "1. Set up MongoDB Atlas cluster"
echo "2. Add these variables to your Render dashboard"
echo "3. Deploy your app!"
echo ""

echo "✅ Your app is ready for production deployment!"

# Generate sample secrets for local testing
echo ""
echo "🔐 SAMPLE GENERATED SECRETS (for reference):"
if command -v openssl &> /dev/null; then
    echo "JWT_SECRET=$(openssl rand -hex 32)"
    echo "REFRESH_TOKEN_SECRET=$(openssl rand -hex 32)"
else
    echo "Install OpenSSL to generate secure secrets"
fi
