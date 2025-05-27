import https from 'https';

const SERVICE_ID = 'service_fdt0zqp';
const TEMPLATE_ID = 'template_98lqij2'; // Use only this single template
const PUBLIC_KEY = 'APwvLUYthDRhNfDSg'; // This is referred to as user_id in the API
const PRIVATE_KEY = 'EVl5OcoYViEhhbWlBCDG5'; // This is referred to as accessToken in the API

/**
 * Sends an email using the Email.js REST API.
 *
 * @param {string} to_email - Recipient's email address (used in templateParams for the template)
 * @param {string} subject - Email subject (used in templateParams)
 * @param {string} message_html - Email body/message in HTML (used in templateParams)
 * @param {object} details - Additional details for the email template (used in templateParams)
 */
const sendEmail = async (to_email, subject, message_html, details = {}) => {
  const templateParams = {
    to_email: to_email,
    subject: subject,
    message_html: message_html,
    from_name: 'ntan',
    reply_to: 'sample1475963@gmail.com',

    // Directly include fields from 'details' that are commonly needed in templates
    // Safely access properties from the details object
    orderId: details.orderId || '',
    orderNumber: details.orderNumber || '',
    customerName: details.customerName || '',
    customerEmail: details.customerEmail || '',
    productInfo: details.productInfo || '',
    totalPrice: details.totalPrice || '',
    refundedAmount: details.refundedAmount || '',
    currency: details.currency || '',
    userId: details.userId || '',
    newRole: details.newRole || '',
    grantedBy: details.grantedBy || '',
    note: details.note || '', // For any miscellaneous notes like in the refund fallback

    // If you still want the full JSON string for some reason (e.g., debugging in email):
    details_json_string: JSON.stringify(details),
  };

  // Detailed logging of templateParams before sending to EmailJS
  console.log('--- Preparing to send email with the following templateParams: ---');
  for (const key in templateParams) {
    if (Object.hasOwnProperty.call(templateParams, key)) {
      if (key === 'message_html') {
        console.log(`PARAM ${key} (see next multi-line log):`);
        console.log(templateParams[key]);
      } else {
        console.log(`PARAM ${key}: ${templateParams[key]}`);
      }
    }
  }
  console.log('-------------------------------------------------------------------');

  const data = JSON.stringify({
    service_id: SERVICE_ID,
    template_id: TEMPLATE_ID,
    user_id: PUBLIC_KEY, // Your Public Key
    template_params: templateParams,
    accessToken: PRIVATE_KEY // Your Private Key
  });

  const options = {
    hostname: 'api.emailjs.com',
    path: '/api/v1.0/email/send',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  return new Promise((resolve, reject) => {
    console.log(`Attempting to send email to ${to_email} via Email.js REST API with subject: ${subject}`);
    
    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      res.on('end', () => {
        console.log(`Email.js API response status: ${res.statusCode}`);
        console.log(`Email.js API response body: ${responseBody}`);
        if (res.statusCode === 200 && responseBody === 'OK') {
          console.log(`Email successfully sent to ${to_email}`);
          resolve({ status: res.statusCode, text: responseBody });
        } else {
          console.error(`Failed to send email to ${to_email}. Status: ${res.statusCode}, Body: ${responseBody}`);
          reject({ status: res.statusCode, text: responseBody, message: 'Failed to send email via Email.js API' });
        }
      });
    });

    req.on('error', (error) => {
      console.error(`Error sending email to ${to_email} via Email.js REST API:`, error);
      reject({ status: 500, text: error.message, message: 'HTTP request error for Email.js API', error: error });
    });

    req.write(data);
    req.end();
  });
};

export default sendEmail;

// Example of how your Email.js template (template_98lqij2) might look:
// Subject: {{subject}}
//
// Body:
// Hi {{to_email}}, (or Hi {{to_name}} if you pass that in templateParams)
//
// {{{message_html}}}
//
// Additional Details:
// {{details_json_string}}
//
// Regards,
// {{from_name}}
//
// ---
// This email was sent from your configured Email.js account (sample1475963@gmail.com)
// You can set a reply_to address in templateParams: {{reply_to}} 