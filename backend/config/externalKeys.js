import dotenv from 'dotenv';
dotenv.config();

export const externalKeys = {
    razorpay: {
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    },
    twilio: {
        account_sid: process.env.TWILIO_ACCOUNT_SID,
        auth_token: process.env.TWILIO_AUTH_TOKEN,
        phone_number: process.env.TWILIO_PHONE_NUMBER,
    }
};

// Optional warning log for missing production keys
if (process.env.NODE_ENV === 'production') {
    if (!externalKeys.razorpay.key_id || externalKeys.razorpay.key_id.startsWith('placeholder')) {
        console.warn('⚠️  CRITICAL: Razorpay API limits are mocked. Add real keys for production deposits.');
    }
}
