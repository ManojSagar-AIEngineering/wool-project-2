import Wallet from '../models/Wallet.js';

// @desc    Process incoming funds to producer (Called Internally by Order flow)
export const processCommissionAndCredit = async (producerId, orderId, finalAmount) => {
    // Platform fee calculation logic (e.g. 5%)
    const commission = Math.round(finalAmount * 0.05);
    const creditAmount = finalAmount - commission;

    let wallet = await Wallet.findOne({ producerId });
    if (!wallet) {
        wallet = new Wallet({ producerId, balance: 0, totalEarned: 0, transactions: [] });
    }

    wallet.balance += creditAmount;
    wallet.totalEarned += creditAmount;

    wallet.transactions.push({
        type: 'sale',
        amount: creditAmount,
        orderId,
        status: 'completed',
        description: `Sale credited minus ₹${commission} platform fee`
    });

    await wallet.save();

    // The Auto-Payout integration triggers immediately if enabled.
    if (wallet.autoPayoutEnabled && wallet.savedBankDetails?.accountNumber) {
        await initiatePayout(producerId, creditAmount, `Auto Payout for Order ${orderId}`);
    }

    return creditAmount;
};

// @desc    Internal function to enqueue or dispatch Bank Transfers
export const initiatePayout = async (producerId, amount, desc) => {
    const wallet = await Wallet.findOne({ producerId });

    // Safety checks
    if (!wallet || wallet.balance < amount) throw new Error('Insufficient Funds');

    // MOCK: This is where we would curl RazorpayX or Stripe Connect `/payouts` API
    // await stripe.transfers.create({ amount: amount*100, currency: 'inr', destination: wallet.savedBankDetails })

    // Deduct locally
    wallet.balance -= amount;
    wallet.transactions.push({
        type: 'withdrawal',
        amount: amount,
        status: 'pending', // Pending until bank settles the webhook confirmation
        description: desc
    });

    await wallet.save();
    return true;
};

// @desc    Get Producer's Wallet & History
// @route   GET /api/wallet
// @access  Private/Producer
export const getMyWallet = async (req, res, next) => {
    try {
        const wallet = await Wallet.findOne({ producerId: req.user.id });
        if (!wallet) return res.status(404).json({ success: false, error: 'Wallet not found' });
        res.json({ success: true, wallet });
    } catch (error) {
        next(error);
    }
};
