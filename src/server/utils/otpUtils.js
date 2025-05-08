import crypto from 'crypto';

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
 * Send OTP via SMS (mock implementation)
 * In a production environment, this would integrate with an SMS service provider like Twilio, AWS SNS, etc.
 * @param {string} phoneNumber - The phone number to send the OTP to
 * @param {string} otp - The OTP to send
 */
export const sendOTPviaSMS = async (phoneNumber, otp) => {
  // In a real implementation, you would integrate with an SMS service
  console.log(`[MOCK SMS] Sending OTP ${otp} to ${phoneNumber}`);
  
  // Return true to simulate successful sending
  return true;
}; 