import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
    type: { type: String, required: true, enum: ['sale', 'withdrawal', 'refund', 'adjustment'] },
    amount: { type: Number, required: true },
    orderId: { type: String, ref: 'Order' },
    status: { type: String, required: true, enum: ['pending', 'completed', 'failed'], default: 'completed' },
    description: { type: String },
    timestamp: { type: Date, default: Date.now }
});

const walletSchema = new mongoose.Schema({
    producerId: { type: String, required: true, unique: true, ref: 'User' },
    balance: { type: Number, required: true, default: 0 },
    totalEarned: { type: Number, required: true, default: 0 },

    // Payout Settings
    autoPayoutEnabled: { type: Boolean, default: false },
    savedBankDetails: {
        accountName: { type: String },
        accountNumber: { type: String },
        ifscCode: { type: String },
        bankName: { type: String }
    },

    // Ledger
    transactions: [transactionSchema]
}, {
    timestamps: true
});

const Wallet = mongoose.model('Wallet', walletSchema);
export default Wallet;
