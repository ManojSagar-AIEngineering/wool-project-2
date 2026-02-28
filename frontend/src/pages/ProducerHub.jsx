import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
    Package, ShoppingCart, Wallet, BarChart2, Store, Settings,
    AlertTriangle, TrendingUp, Star, Plus, Upload, ArrowRight, Bell
} from 'lucide-react';
import { getProductsByProducer, checkLowStock, seedDemoProducts } from '../services/productService';
import { getOrdersByProducer, seedDemoOrders } from '../services/orderService';
import { getWallet, seedDemoWallet } from '../services/walletService';
import { getProducerStats } from '../services/analyticsService';
import { getProducerRating, seedDemoRatings } from '../services/storeService';
import BackButton from '../components/BackButton';
import styles from './ProducerHub.module.css';

const NAV_CARDS = [
    { to: '/products', icon: Package, label: 'My Products', desc: 'Add, edit, manage listings', color: '#D87D4A' },
    { to: '/orders', icon: ShoppingCart, label: 'Orders', desc: 'View and update incoming orders', color: '#5C8FDB' },
    { to: '/inventory', icon: AlertTriangle, label: 'Inventory', desc: 'Stock levels and low-stock alerts', color: '#F59E0B' },
    { to: '/wallet', icon: Wallet, label: 'Wallet', desc: 'Earnings, transactions, withdrawals', color: '#4CAF50' },
    { to: '/analytics', icon: BarChart2, label: 'Sales Analytics', desc: 'Revenue charts and best-sellers', color: '#CE93D8' },
    { to: '/store-settings', icon: Store, label: 'My Store', desc: 'Branding, logo, banner, social links', color: '#F06292' },
];

const ProducerHub = () => {
    const { user, isProducer, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [wallet, setWallet] = useState(null);
    const [lowStock, setLowStock] = useState([]);
    const [rating, setRating] = useState(null);
    const [pendingOrders, setPendingOrders] = useState(0);

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        if (!isProducer && !isAdmin) { navigate('/marketplace'); return; }

        const uid = user.uid;
        // Seed demo data for a clean first visit
        seedDemoProducts(uid);
        seedDemoWallet(uid);

        const products = getProductsByProducer(uid);
        const pids = products.map(p => p.id);

        seedDemoOrders(uid, pids);
        seedDemoRatings(uid, pids);

        const orders = getOrdersByProducer(uid);
        setStats(getProducerStats(uid));
        setWallet(getWallet(uid));
        setLowStock(checkLowStock(uid));
        setRating(getProducerRating(uid));
        setPendingOrders(orders.filter(o => o.status === 'pending').length);
    }, [user]);

    if (!user || (!isProducer && !isAdmin)) return null;

    return (
        <div className={styles.page}>
            <div className={styles.bgGradient} />
            <div className={styles.inner}>
                {/* Header */}
                <div className={styles.header}>
                    <div>
                        <div style={{ marginBottom: '8px' }}>
                            <BackButton fallbackPath="/" label="Back to Site" />
                        </div>
                        <h1 className={styles.title}>Producer Hub</h1>
                        <p className={styles.subtitle}>Welcome back, <strong>{user.name}</strong> — manage your wool business</p>
                    </div>
                    <Link to="/products" className={styles.addBtn}>
                        <Plus size={16} /> Add Product
                    </Link>
                </div>

                {/* Alerts */}
                {(lowStock.length > 0 || pendingOrders > 0) && (
                    <div className={styles.alerts}>
                        {lowStock.length > 0 && (
                            <Link to="/inventory" className={`${styles.alert} ${styles.alertWarn}`}>
                                <AlertTriangle size={16} />
                                <span><strong>{lowStock.length}</strong> product{lowStock.length > 1 ? 's' : ''} {lowStock.some(p => p.stock === 0) ? 'out of' : 'low on'} stock</span>
                                <ArrowRight size={14} />
                            </Link>
                        )}
                        {pendingOrders > 0 && (
                            <Link to="/orders" className={`${styles.alert} ${styles.alertInfo}`}>
                                <Bell size={16} />
                                <span><strong>{pendingOrders}</strong> new order{pendingOrders > 1 ? 's' : ''} awaiting confirmation</span>
                                <ArrowRight size={14} />
                            </Link>
                        )}
                    </div>
                )}

                {/* KPI Cards */}
                {stats && wallet && (
                    <div className={styles.kpiGrid}>
                        {[
                            { label: 'Total Revenue', value: `₹${(stats.totalRevenue || wallet.totalEarned || 0).toLocaleString()}`, icon: TrendingUp, color: '#4CAF50' },
                            { label: 'Wallet Balance', value: `₹${wallet.balance.toLocaleString()}`, icon: Wallet, color: '#5C8FDB' },
                            { label: 'Total Orders', value: stats.totalOrders, icon: ShoppingCart, color: '#D87D4A' },
                            { label: 'Avg Rating', value: rating?.count > 0 ? `${rating.avg} ★` : '—', icon: Star, color: '#F59E0B' },
                        ].map((k, i) => (
                            <motion.div key={i} className={styles.kpiCard} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
                                <k.icon size={22} style={{ color: k.color }} />
                                <div className={styles.kpiValue}>{k.value}</div>
                                <div className={styles.kpiLabel}>{k.label}</div>
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* Nav Cards */}
                <div className={styles.navGrid}>
                    {NAV_CARDS.map((card, i) => (
                        <motion.div key={card.to} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
                            <Link to={card.to} className={styles.navCard} style={{ '--card-color': card.color }}>
                                <div className={styles.navCardIcon} style={{ background: `${card.color}18`, color: card.color }}>
                                    <card.icon size={26} />
                                </div>
                                <div className={styles.navCardText}>
                                    <h3>{card.label}</h3>
                                    <p>{card.desc}</p>
                                </div>
                                <ArrowRight size={18} className={styles.navCardArrow} />
                            </Link>
                        </motion.div>
                    ))}
                </div>

                {/* Store Preview Link */}
                {user?.uid && (
                    <Link to={`/store/${user.uid}`} className={styles.storeLinkBar}>
                        <Store size={15} /> View your public store page <ArrowRight size={14} />
                    </Link>
                )}
            </div>
        </div>
    );
};

export default ProducerHub;
