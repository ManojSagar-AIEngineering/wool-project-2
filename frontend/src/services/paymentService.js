export const UPI_APPS = [
    { id: 'gpay', name: 'Google Pay', icon: 'https://cdn.iconscout.com/icon/free/png-256/google-pay-2038779-1721516.png' },
    { id: 'phonepe', name: 'PhonePe', icon: 'https://cdn.iconscout.com/icon/free/png-256/phonepe-226450.png' },
    { id: 'paytm', name: 'Paytm', icon: 'https://cdn.iconscout.com/icon/free/png-256/paytm-226456.png' }
];

export const processPayment = async (method, details, amount) => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simple mock validation logic
    if (amount <= 0) return { success: false, error: 'Invalid amount.' };

    switch (method) {
        case 'upi':
            if (!details.upiId?.includes('@')) {
                return { success: false, error: 'Invalid UPI ID format.' };
            }
            return { success: true, transactionId: `TXN_UPI_${Date.now()}` };

        case 'card':
            if (details.cardNumber?.length < 15) {
                return { success: false, error: 'Invalid card number.' };
            }
            if (!details.cardExpiry || !details.cardCvv) {
                return { success: false, error: 'Card expiry and CVV required.' };
            }
            return { success: true, transactionId: `TXN_CARD_${Date.now()}` };

        case 'netbanking':
            if (!details.bank) {
                return { success: false, error: 'Please select a bank.' };
            }
            return { success: true, transactionId: `TXN_NB_${Date.now()}` };

        case 'wallet':
            if (!details.wallet) {
                return { success: false, error: 'Please select a wallet.' };
            }
            return { success: true, transactionId: `TXN_WAL_${Date.now()}` };

        case 'cod':
            return { success: true, transactionId: `TXN_COD_${Date.now()}` };

        default:
            return { success: false, error: 'Unknown payment method.' };
    }
};
