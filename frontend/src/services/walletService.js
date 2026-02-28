/**
 * walletService.js — Producer Wallet, Earnings, Withdrawals
 *
 * localStorage keys:
 *   wool_wallets      — map of { [producerId]: { balance, totalEarned, pendingWithdrawal } }
 *   wool_transactions — array of transaction objects
 */

const WALLETS_KEY = 'wool_wallets';
const TXNS_KEY = 'wool_transactions';

export const getWallets = () => JSON.parse(localStorage.getItem(WALLETS_KEY) || '{}');
const saveWallets = (w) => localStorage.setItem(WALLETS_KEY, JSON.stringify(w));
const getTxns = () => JSON.parse(localStorage.getItem(TXNS_KEY) || '[]');
const saveTxns = (t) => localStorage.setItem(TXNS_KEY, JSON.stringify(t));
const genId = () => `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// ─── Wallet Object ─────────────────────────────────────────────────────────────
const ensureWallet = (producerId) => {
    const wallets = getWallets();
    if (!wallets[producerId]) {
        wallets[producerId] = {
            balance: 0,
            totalEarned: 0,
            pendingWithdrawal: 0,
            autoPayoutEnabled: false,
            savedBankDetails: null
        };
        saveWallets(wallets);
    }
    return wallets[producerId];
};

// ─── Read ─────────────────────────────────────────────────────────────────────
export const getWallet = (producerId) => ensureWallet(producerId);

export const getTransactions = (producerId) =>
    getTxns()
        .filter(t => t.producerId === producerId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

// ─── Settings ──────────────────────────────────────────────────────────────────
export const updateWalletSettings = (producerId, settings) => {
    const wallets = getWallets();
    const wallet = ensureWallet(producerId);

    // settings = { autoPayoutEnabled: boolean, savedBankDetails: object }
    if (settings.savedBankDetails !== undefined) wallet.savedBankDetails = settings.savedBankDetails;
    if (settings.autoPayoutEnabled !== undefined) wallet.autoPayoutEnabled = settings.autoPayoutEnabled;

    wallets[producerId] = wallet;
    saveWallets(wallets);
    return wallet;
};

// ─── Record a sale ─────────────────────────────────────────────────────────────
export const recordSale = (producerId, amount, orderId) => {
    const wallet = ensureWallet(producerId);

    // Platform fee: 5%
    const platformFee = Math.round(amount * 0.05);
    const credited = amount - platformFee;

    const wallets = getWallets();
    wallets[producerId].balance += credited;
    wallets[producerId].totalEarned += credited;
    saveWallets(wallets);

    const txns = getTxns();
    txns.push({
        id: genId(), producerId, type: 'sale',
        amount: credited, grossAmount: amount, fee: platformFee,
        orderId, description: `Sale — Order ${orderId}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
    });
    saveTxns(txns);

    // Automatic Payout Logic
    // If enabled, immediately pull everything recently added to balance out to withdrawal
    const updatedWallet = getWallets()[producerId];
    if (updatedWallet.autoPayoutEnabled && updatedWallet.savedBankDetails) {
        // Automatically request withdrawing the newly credited amount
        // Wait 1ms so withdrawal date is sequentially after the sale date
        setTimeout(() => {
            requestWithdrawal(producerId, credited, updatedWallet.savedBankDetails, `Auto Payout — Order ${orderId}`);
        }, 10);
    }
};

// ─── Process Refund ────────────────────────────────────────────────────────────
export const processRefund = (producerId, amount, orderId) => {
    const wallets = getWallets();
    const wallet = wallets[producerId] || { balance: 0, totalEarned: 0, pendingWithdrawal: 0 };
    const refund = Math.round(amount * 0.95); // refund the net (same as what was credited)

    wallet.balance = Math.max(0, wallet.balance - refund);
    wallet.totalEarned = Math.max(0, wallet.totalEarned - refund);
    wallets[producerId] = wallet;
    saveWallets(wallets);

    const txns = getTxns();
    txns.push({
        id: genId(), producerId, type: 'refund',
        amount: -refund, orderId,
        description: `Refund — Order ${orderId}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
    });
    saveTxns(txns);
};

export const requestWithdrawal = (producerId, amount, bankDetails, customDesc = null) => {
    const wallet = ensureWallet(producerId);
    if (amount <= 0) return { success: false, error: 'Enter a valid amount.' };
    if (amount > wallet.balance) return { success: false, error: `Insufficient balance. Available: ₹${wallet.balance.toLocaleString()}` };
    if (!bankDetails?.accountNumber) return { success: false, error: 'Bank account number is required.' };
    if (!bankDetails?.ifsc) return { success: false, error: 'IFSC code is required.' };

    const wallets = getWallets();
    wallets[producerId].balance -= amount;
    wallets[producerId].pendingWithdrawal = (wallets[producerId].pendingWithdrawal || 0) + amount;
    saveWallets(wallets);

    const txns = getTxns();
    txns.push({
        id: genId(), producerId, type: 'withdrawal',
        amount: -amount,
        bankDetails: {
            accountNumber: bankDetails.accountNumber,
            accountName: bankDetails.accountName || '',
            ifsc: bankDetails.ifsc,
            bankName: bankDetails.bankName || '',
        },
        description: customDesc || `Withdrawal to ${bankDetails.bankName || 'Bank'} ****${bankDetails.accountNumber.slice(-4)}`,
        status: 'pending',
        createdAt: new Date().toISOString(),
    });
    saveTxns(txns);

    // Simulate processing after 3s (demo)
    setTimeout(() => {
        const w2 = getWallets();
        if (w2[producerId]) {
            w2[producerId].pendingWithdrawal = Math.max(0, (w2[producerId].pendingWithdrawal || 0) - amount);
            saveWallets(w2);
        }
        const t2 = getTxns();
        const last = t2.findLast(t => t.producerId === producerId && t.type === 'withdrawal' && t.status === 'pending');
        if (last) { last.status = 'completed'; saveTxns(t2); }
    }, 3000);

    return { success: true };
};

// ─── Seed Demo Wallet ─────────────────────────────────────────────────────────
export const seedDemoWallet = (producerId) => {
    const existing = getWallets()[producerId];
    if (existing && existing.balance > 0) return;

    const wallets = getWallets();
    wallets[producerId] = { balance: 42500, totalEarned: 94100, pendingWithdrawal: 0 };
    saveWallets(wallets);

    const now = Date.now();
    const txns = getTxns();
    const demos = [
        { type: 'sale', amount: 11400, description: 'Sale — Order ord_demo_1', status: 'completed', createdAt: new Date(now - 2 * 86400000).toISOString() },
        { type: 'sale', amount: 3900, description: 'Sale — Order ord_demo_2', status: 'completed', createdAt: new Date(now - 5 * 86400000).toISOString() },
        { type: 'withdrawal', amount: -15000, description: 'Withdrawal to SBI ****4321', status: 'completed', createdAt: new Date(now - 8 * 86400000).toISOString() },
        { type: 'sale', amount: 25600, description: 'Sale — Order ord_demo_3', status: 'completed', createdAt: new Date(now - 14 * 86400000).toISOString() },
        { type: 'sale', amount: 7800, description: 'Sale — Order ord_demo_4', status: 'completed', createdAt: new Date(now - 20 * 86400000).toISOString() },
    ];
    demos.forEach(d => txns.push({ id: genId(), producerId, ...d }));
    saveTxns(txns);
};
