import axios from 'axios';
import crypto from 'crypto';

// PhonePe API configs
const PHONEPE_API_URL = process.env.PHONEPE_API_URL || 'https://api.phonepe.com/apis/hermes';
const PHONEPE_MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID;
const PHONEPE_SALT_KEY = process.env.PHONEPE_SALT_KEY;
const PHONEPE_SALT_INDEX = process.env.PHONEPE_SALT_INDEX || '1';

// Check if PhonePe integration is enabled (API key exists)
const isPhonePeEnabled = () => {
  return !!PHONEPE_MERCHANT_ID && !!PHONEPE_SALT_KEY;
};

// Generate SHA256 hash for PhonePe payload
const generateSHA256Hash = (payload) => {
  const hmac = crypto.createHmac('sha256', PHONEPE_SALT_KEY);
  hmac.update(payload);
  return hmac.digest('hex');
};

// Create a PhonePe order
const createPhonePeOrder = async (orderId, amount, customerPhone, customerEmail, callbackUrl) => {
  try {
    // If PhonePe integration is not enabled, use demo payment
    if (!isPhonePeEnabled()) {
      console.log('PhonePe API keys not found. Using demo payment.');
      return createDemoPayment(orderId, amount);
    }

    // Real PhonePe integration
    const merchantTransactionId = `txn_${orderId}_${Date.now()}`;
    
    const payload = {
      merchantId: PHONEPE_MERCHANT_ID,
      merchantTransactionId: merchantTransactionId,
      merchantUserId: `MUID_${Date.now()}`,
      amount: amount * 100, // Convert to lowest denomination (paisa)
      redirectUrl: `${callbackUrl}?order=${orderId}`,
      redirectMode: "REDIRECT",
      callbackUrl: `${callbackUrl}?order=${orderId}`,
      mobileNumber: customerPhone,
      paymentInstrument: {
        type: "PAY_PAGE"
      }
    };

    const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
    const checksum = `${generateSHA256Hash(base64Payload)}###${PHONEPE_SALT_INDEX}`;

    const response = await axios.post(
      `${PHONEPE_API_URL}/pg/v1/pay`,
      {
        request: base64Payload
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-VERIFY': checksum
        }
      }
    );

    console.log('PhonePe order created:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error creating PhonePe order:', error);
    
    // Fallback to demo payment if real payment fails
    return createDemoPayment(orderId, amount);
  }
};

// Create a demo payment (when API keys not available or errors)
const createDemoPayment = (orderId, amount) => {
  const mockTransactionId = `demo_txn_${Date.now()}`;
  
  console.log('Creating demo PhonePe payment for order:', orderId);
  
  return {
    success: true,
    code: 'PAYMENT_INITIATED',
    data: {
      merchantId: 'DEMO_MERCHANT',
      merchantTransactionId: mockTransactionId,
      instrumentResponse: {
        type: 'DEMO_PAY_PAGE',
        redirectInfo: {
          url: '/demo-payment-success?orderId=' + orderId,
          method: 'GET'
        }
      },
      amount: amount * 100, // in paisa 
    },
    message: 'Demo payment successful',
    demo: true
  };
};

// Verify PhonePe payment status
const verifyPayment = async (merchantTransactionId) => {
  try {
    // If PhonePe integration is not enabled, use demo verification
    if (!isPhonePeEnabled()) {
      console.log('PhonePe API keys not found. Using demo verification.');
      return {
        success: true,
        code: 'PAYMENT_SUCCESS',
        data: {
          merchantId: 'DEMO_MERCHANT',
          merchantTransactionId: merchantTransactionId,
          transactionId: `demo_${merchantTransactionId}`,
          amount: 0, // Will be updated from actual order
          state: 'COMPLETED',
          responseCode: 'SUCCESS'
        }
      };
    }

    // Real PhonePe verification
    const checksum = `${generateSHA256Hash(`/pg/v1/status/${PHONEPE_MERCHANT_ID}/${merchantTransactionId}`)}###${PHONEPE_SALT_INDEX}`;
    
    const response = await axios.get(
      `${PHONEPE_API_URL}/pg/v1/status/${PHONEPE_MERCHANT_ID}/${merchantTransactionId}`,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-VERIFY': checksum,
          'X-MERCHANT-ID': PHONEPE_MERCHANT_ID
        }
      }
    );

    console.log('PhonePe payment verification response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error verifying PhonePe payment:', error);
    throw error;
  }
};

export default {
  isPhonePeEnabled,
  createPhonePeOrder,
  verifyPayment,
  createDemoPayment
}; 