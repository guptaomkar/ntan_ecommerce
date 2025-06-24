# Database Setup and Company Owner Management

This document provides instructions for setting up the database and managing the company owner account.

## Overview

The application includes special scripts to help with database management:

1. `clearDatabase.js` - Clears all collections in the MongoDB database
2. `setupCompanyOwner.js` - Creates/updates a company owner account with admin privileges
3. Combined reset script for convenience

## Usage Instructions

### Clearing the Database

To clear all data from the database:

```bash
npm run clear:db
```

This will:
- Connect to MongoDB
- Delete all documents from all collections
- Ask for confirmation before proceeding (respond with 'yes' to confirm)

### Setting Up the Company Owner

To create or update the company owner account:

```bash
npm run setup:owner
```

This will:
- Create a company owner account if it doesn't exist
- Update an existing company owner account with proper privileges if needed
- Use the email/password from environment variables or default to:
  - Email: `owner@company.com`
  - Password: `company123`

### Complete Reset

To clear the database and set up the company owner in one command:

```bash
npm run reset:db
```

## Environment Variables

You can customize the setup by setting these environment variables:

```
MONGODB_URI=mongodb+srv://himanshu:FiiGVU6NqpzzD8Q4@sher.svcm4sg.mongodb.net/n_tan?retryWrites=true&w=majority&appName=Sherdb
COMPANY_OWNER_EMAIL=owner@company.com
COMPANY_OWNER_PASSWORD=company123
CLEAR_DATABASE=true  # Only for complete database clearing
```

## Authentication Bypass

The system includes a bypass mechanism for the company owner to access the application even when the database is empty or being reset. This works through:

1. Frontend detection of company owner credentials
2. Backend middleware to allow special company owner ID access

## Troubleshooting

If you encounter issues:

1. Check MongoDB connection string in `.env`
2. Verify the company owner email/password in both frontend and backend 
3. Run the setup script and check console for success/error messages
4. Clear browser storage/cookies after resetting the database 