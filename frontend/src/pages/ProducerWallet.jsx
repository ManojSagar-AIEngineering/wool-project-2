import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Wallet, TrendingUp, ArrowDown, Clock, CheckCircle, Loader, AlertCircle, Building, Settings } from 'lucide-react';
import { getWallet, getTransactions, requestWithdrawal, updateWalletSettings } from '../services/walletService';
import styles from './ProducerWallet.module.css';

const TXN_ICONS = { sale: TrendingUp, withdrawal: ArrowDown, refund: AlertCircle };
const TXN_COLORS = { sale: '#4CAF50', withdrawal: '#ef4444', refund: '#F59E0B' };

const ProducerWallet = () => {
    const { user, isProducer, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [wallet, setWallet] = useState({ balance: 0, totalEarned: 0, pendingWithdrawal: 0 });
    const [txns, setTxns] = useState([]);
    const [form, setForm] = useState({ amount: '', accountNumber: '', accountName: '', ifsc: '', bankName: '' });
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [showWithdraw, setShowWithdraw] = useState(false);
    const [filter, setFilter] = useState('all');

    const refresh = () => {
        if (!user) return;
        setWallet(getWallet(user.uid));
        setTxns(getTransactions(user.uid));
    };

    useEffect(() => { if (!user) { navigate('/login'); return; } refresh(); }, [user]);

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 3000); };
    const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

    const handleWithdraw = async (e) => {
        e.preventDefault();
        setLoading(true);
        await new Promise(r => setTimeout(r, 800));
        const result = requestWithdrawal(user.uid, parseFloat(form.amount), form);
        setLoading(false);
        if (!result.success) { msg(result.error, 'error'); return; }

        // Save these details so we can use them for Auto-Payouts later
        if (!wallet.savedBankDetails) {
            updateWalletSettings(user.uid, { savedBankDetails: form });
        }

        msg('Withdrawal request submitted! Processing in 1-2 business days.');
        setShowWithdraw(false);
        setForm({ amount: '', accountNumber: '', accountName: '', ifsc: '', bankName: '' });
        setTimeout(refresh, 500);
    };

    const handleToggleAutoPayout = () => {
        if (!wallet.autoPayoutEnabled && !wallet.savedBankDetails) {
            msg('Please complete a manual withdrawal first to securely save your bank details.', 'error');
            setShowWithdraw(true);
            return;
        }

        const newSetting = !wallet.autoPayoutEnabled;
        updateWalletSettings(user.uid, { autoPayoutEnabled: newSetting });
        setWallet(p => ({ ...p, autoPayoutEnabled: newSetting }));
        msg(`Automatic Payouts are now ${newSetting ? 'ENABLED' : 'DISABLED'}.`);
    };

    const displayed = filter === 'all' ? txns : txns.filter(t => t.type === filter);

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.header}>
                    <h1 className={styles.title}><Wallet size={24} /> Producer Wallet</h1>
                    <Link to="/producer" className={styles.backBtn}>← Hub</Link>
                </div>

                {feedback && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>{feedback.text}</motion.div>}

                {/* Balance Cards */}
                <div className={styles.walletGrid}>
                    <div className={styles.balanceCard}>
                        <div className={styles.balanceLabel}>Available Balance</div>
                        <div className={styles.balanceValue}>₹{wallet.balance.toLocaleString()}</div>
                        <button className={styles.withdrawBtn} onClick={() => setShowWithdraw(p => !p)}>
                            <ArrowDown size={15} /> Withdraw to Bank
                        </button>
                    </div>
                    <div className={styles.statCard}>
                        <TrendingUp size={20} style={{ color: '#4CAF50' }} />
                        <div className={styles.statVal}>₹{wallet.totalEarned.toLocaleString()}</div>
                        <div className={styles.statLabel}>Total Earned</div>
                    </div>
                    <div className={styles.statCard}>
                        <Clock size={20} style={{ color: '#F59E0B' }} />
                        <div className={styles.statVal}>₹{(wallet.pendingWithdrawal || 0).toLocaleString()}</div>
                        <div className={styles.statLabel}>Pending Withdrawal</div>
                    </div>
                </div>

                {/* Platform Fee Note */}
                <div className={styles.feeNote}><AlertCircle size={13} /> 5% platform fee is deducted on each sale. You receive 95% of each order value.</div>

                {/* Payout Settings Card */}
                <div className={styles.settingsCard}>
                    <div className={styles.settingsInfo}>
                        <h3><Settings size={18} /> Automatic Payouts</h3>
                        <p>Turn this on to automatically withdraw all newly earned funds straight to your bank account.</p>
                    </div>
                    <button
                        className={`${styles.toggleBtn} ${wallet.autoPayoutEnabled ? styles.enabled : ''}`}
                        onClick={handleToggleAutoPayout}
                    >
                        {wallet.autoPayoutEnabled ? '✅ Enabled' : 'Off'}
                    </button>
                </div>

                {/* Withdrawal Form */}
                {showWithdraw && (
                    <motion.div className={styles.withdrawForm} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                        <h3 className={styles.withdrawTitle}><Building size={16} /> Withdraw to Bank Account</h3>
                        <form onSubmit={handleWithdraw}>
                            <div className={styles.formGrid}>
                                <div className={styles.field}>
                                    <label className={styles.label}>Withdrawal Amount (₹) *</label>
                                    <input className={styles.input} type="number" min="100" max={wallet.balance} step="100" placeholder="1000" value={form.amount} onChange={set('amount')} required />
                                    <span className={styles.hint}>Min ₹100 · Max ₹{wallet.balance.toLocaleString()}</span>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Bank Name</label>
                                    <input className={styles.input} placeholder="e.g. State Bank of India" value={form.bankName} onChange={set('bankName')} />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Account Holder Name *</label>
                                    <input className={styles.input} placeholder="Full name as per bank" value={form.accountName} onChange={set('accountName')} required />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Account Number *</label>
                                    <input className={styles.input} placeholder="Bank account number" value={form.accountNumber} onChange={set('accountNumber')} required />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>IFSC Code *</label>
                                    <input className={styles.input} placeholder="SBIN0001234" value={form.ifsc} onChange={set('ifsc')} required />
                                </div>
                            </div>
                            <div className={styles.withdrawActions}>
                                <button type="button" className={styles.cancelBtn} onClick={() => setShowWithdraw(false)}>Cancel</button>
                                <button type="submit" className={styles.confirmBtn} disabled={loading}>
                                    {loading ? <><Loader size={14} className={styles.spin} /> Processing...</> : 'Confirm Withdrawal'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                )}

                {/* Transaction History */}
                <div className={styles.txnSection}>
                    <div className={styles.txnHeader}>
                        <h3 className={styles.txnTitle}>Transaction History</h3>
                        <div className={styles.filterRow}>
                            {['all', 'sale', 'withdrawal', 'refund'].map(f => (
                                <button key={f} className={`${styles.filterBtn} ${filter === f ? styles.filterActive : ''}`} onClick={() => setFilter(f)}>
                                    {f.charAt(0).toUpperCase() + f.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className={styles.txnList}>
                        {displayed.length === 0 && <div className={styles.emptyTxn}>No transactions {filter !== 'all' ? `of type "${filter}"` : ''} yet.</div>}
                        {displayed.map(t => {
                            const Icon = TXN_ICONS[t.type] || CheckCircle;
                            const color = TXN_COLORS[t.type] || 'var(--text)';
                            const positive = t.amount > 0;
                            return (
                                <div key={t.id} className={styles.txnRow}>
                                    <div className={styles.txnIcon} style={{ background: `${color}16`, color }}>
                                        <Icon size={17} />
                                    </div>
                                    <div className={styles.txnDetails}>
                                        <div className={styles.txnDesc}>{t.description}</div>
                                        <div className={styles.txnDate}>{new Date(t.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                                    </div>
                                    <div className={styles.txnRight}>
                                        <div className={styles.txnAmount} style={{ color: positive ? '#4CAF50' : '#ef4444' }}>
                                            {positive ? '+' : ''}₹{Math.abs(t.amount).toLocaleString()}
                                        </div>
                                        <span className={`${styles.txnStatus} ${t.status === 'completed' ? styles.statusDone : styles.statusPending}`}>
                                            {t.status}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProducerWallet;
