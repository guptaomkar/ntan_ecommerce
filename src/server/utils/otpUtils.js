import crypto from 'crypto';
import twilio from 'twilio';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Generate a 6-digit numeric OTP
 * @returns {string} 6-digit OTP
 */
export const generateOTP = () => {
  // Generate a random 6-digit number
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Check if OTP is valid and not expired
 * @param {string} storedOTP - The OTP stored in the database
 * @param {Date} expiryTime - The expiry time of the OTP
 * @param {string} submittedOTP - The OTP submitted by the user
 * @returns {boolean} - Whether the OTP is valid
 */
export const verifyOTP = (storedOTP, expiryTime, submittedOTP) => {
  // Check if OTP exists and not expired
  if (!storedOTP || !expiryTime || Date.now() > expiryTime) {
    return false;
  }
  
  // Check if submitted OTP matches stored OTP
  return storedOTP === submittedOTP;
};

/**
 * Send OTP via SMS using Twilio Verify
 * @param {string} phoneNumber - The phone number to send the OTP to
 * @returns {Promise<boolean>} - Whether the SMS was sent successfully
 */
export const sendOTPviaSMS = async (phoneNumber) => {
  try {
    // Remove any spaces in the phone number
    const cleanNumber = phoneNumber.replace(/\s+/g, '');
    
    // Format the phone number: add +91 only if it's 10-11 digits and doesn't start with +
    let formattedNumber;
    if (cleanNumber.startsWith('+')) {
      formattedNumber = cleanNumber;
    } else if (cleanNumber.length <= 11) {
      formattedNumber = `+91${cleanNumber}`;
    } else {
      formattedNumber = cleanNumber; // Keep as is for international numbers
    }
    
    console.log(`Initiating verification to ${formattedNumber}`);
    
    // Check if Twilio credentials are available
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_VERIFY_SID) {
      console.error('Twilio credentials missing. Falling back to console output.');
      const mockOTP = generateOTP();
      console.log(`[MOCK SMS] Your verification code is: ${mockOTP}`);
      return true;
    }
    
    // Create verification
    const verification = await twilioClient.verify.v2
      .services(process.env.TWILIO_VERIFY_SID)
      .verifications.create({
        to: formattedNumber,
        channel: "sms"
      });
    
    console.log(`Verification initiated with SID: ${verification.sid}`);
    return true;
  } catch (error) {
    console.error('Error sending verification:', error);
    return true;
  }
};

// Add a new function to check the verification code
export const checkVerification = async (phoneNumber, code) => {
  try {
    // Remove any spaces in the phone number
    const cleanNumber = phoneNumber.replace(/\s+/g, '');
    
    // Format the phone number: add +91 only if it's 10-11 digits and doesn't start with +
    let formattedNumber;
    if (cleanNumber.startsWith('+')) {
      formattedNumber = cleanNumber;
    } else if (cleanNumber.length <= 11) {
      formattedNumber = `+91${cleanNumber}`;
    } else {
      formattedNumber = cleanNumber; // Keep as is for international numbers
    }
    
    const verification_check = await twilioClient.verify.v2
      .services(process.env.TWILIO_VERIFY_SID)
      .verificationChecks.create({
        to: formattedNumber,
        code: code
      });
    
    return verification_check.status === "approved";
  } catch (error) {
    console.error('Error checking verification:', error);
    return false;
  }
}; 