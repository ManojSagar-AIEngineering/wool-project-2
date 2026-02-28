import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getBatches, getRequestsForFarmer, dismissRequest } from '../services/batchService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Package, Scale, Users, TrendingUp, ArrowUpRight, Bell, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Dashboard.module.css';

const COLORS = ['#D87D4A', '#8D6E63', '#388E3C', '#5D4037', '#F0A070'];

const fadeUp = (i = 0) => ({
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } },
});

const Dashboard = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const [batches, setBatches] = useState([]);
    const [stats, setStats] = useState({ totalBatches: 0, totalWeight: 0, woolTypes: [], monthlyData: [] });
    const [requests, setRequests] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            const data = await getBatches();
            setBatches(data);
            calculateStats(data);

            // If user is farmer (or we assume mock farmer), load requests
            if (user) {
                // In a real app we'd use user.uid, but all mock batches are assigned to 'mock-farmer-id'
                const mockAssignedId = 'mock-farmer-id';
                const reqs = await getRequestsForFarmer(mockAssignedId);
                setRequests(reqs.filter(r => r.status === 'Pending'));
            }
        };
        fetchData();
    }, [user]);

    const handleDismiss = async (id) => {
        await dismissRequest(id);
        setRequests(prev => prev.filter(r => r.id !== id));
    };

    const calculateStats = (data) => {
        const totalBatches = data.length;
        const totalWeight = data.reduce((sum, b) => sum + Number(b.weight), 0);
        const typeCount = data.reduce((acc, b) => { acc[b.type] = (acc[b.type] || 0) + 1; return acc; }, {});
        const woolTypes = Object.entries(typeCount).map(([name, value]) => ({ name, value }));
        // Mock monthly
        const monthlyData = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((m, i) => ({ month: m, kg: Math.round(Math.random() * 800 + 200) }));
        setStats({ totalBatches, totalWeight, woolTypes, monthlyData });
    };

    const statCards = [
        { icon: <Package size={22} />, label: 'Total Batches', value: stats.totalBatches, unit: '' },
        { icon: <Scale size={22} />, label: 'Total Weight', value: stats.totalWeight, unit: ' kg' },
        { icon: <Users size={22} />, label: 'Active Farmers', value: 12, unit: '' },
        { icon: <TrendingUp size={22} />, label: 'Avg Batch Size', value: stats.totalBatches ? Math.round(stats.totalWeight / stats.totalBatches) : 0, unit: ' kg' },
    ];

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.pageHeader}>
                    <div>
                        <h1 className={styles.pageTitle}>{t('nav_dashboard')}</h1>
                        <p className={styles.pageSub}>Cooperative overview and batch analytics</p>
                    </div>
                    <Link to="/log-batch" className="btn-primary">+ Log New Batch</Link>
                </div>

                {/* Notifications Panel */}
                <AnimatePresence>
                    {requests.length > 0 && (
                        <motion.div
                            className={styles.notificationCard}
                            initial={{ opacity: 0, y: -20, height: 0 }}
                            animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: '2rem' }}
                            exit={{ opacity: 0, height: 0, marginBottom: 0, overflow: 'hidden' }}
                        >
                            <div className={styles.notificationHeader}>
                                <h3 className={styles.notificationTitle}>
                                    <Bell size={18} fill="var(--accent)" />
                                    New Buyer Requests ({requests.length})
                                </h3>
                            </div>
                            <div className={styles.requestList}>
                                {requests.map(req => (
                                    <motion.div key={req.id} className={styles.requestItem} layout exit={{ opacity: 0, x: -50 }}>
                                        <div className={styles.reqInfo}>
                                            <span className={styles.reqBuyer}>{req.buyerInfo?.name}</span> wants to buy
                                            <Link to={`/batch/${req.batchId}`} className={styles.reqBatchLink}> Batch #{req.batchId}</Link>
                                            ({req.batchDetails?.weight} kg {req.batchDetails?.type})
                                        </div>
                                        <div className={styles.reqActions}>
                                            <button className={styles.btnApprove} onClick={() => handleDismiss(req.id)}>
                                                <Check size={16} /> Contact & Approve
                                            </button>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Stat Cards */}
                <div className={styles.statGrid}>
                    {statCards.map((s, i) => (
                        <motion.div key={i} className={styles.statCard} {...fadeUp(i)}>
                            <div className={styles.statIcon}>{s.icon}</div>
                            <div className={styles.statInfo}>
                                <span className={styles.statLabel}>{s.label}</span>
                                <span className={styles.statValue}>{s.value}{s.unit}</span>
                            </div>
                            <ArrowUpRight size={20} className={styles.statArrow} />
                        </motion.div>
                    ))}
                </div>

                {/* Charts Row */}
                <div className={styles.chartsRow}>
                    <motion.div className={styles.chartCard} {...fadeUp(0.4)}>
                        <h2 className={styles.chartTitle}>Wool Type Distribution</h2>
                        <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                                <Pie data={stats.woolTypes} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={4} dataKey="value">
                                    {stats.woolTypes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                </Pie>
                                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </motion.div>

                    <motion.div className={styles.chartCard} {...fadeUp(0.5)}>
                        <h2 className={styles.chartTitle}>Monthly Volume (kg)</h2>
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={stats.monthlyData} margin={{ left: -20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }} />
                                <Bar dataKey="kg" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                                <defs>
                                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#D87D4A" />
                                        <stop offset="100%" stopColor="#5D4037" />
                                    </linearGradient>
                                </defs>
                            </BarChart>
                        </ResponsiveContainer>
                    </motion.div>
                </div>

                {/* Recent Batches Table */}
                <motion.div className={styles.tableCard} {...fadeUp(0.6)}>
                    <div className={styles.tableHeader}>
                        <h2 className={styles.chartTitle}>Recent Batches</h2>
                        <Link to="/marketplace" className={styles.seeAll}>See All →</Link>
                    </div>
                    <div className={styles.tableWrap}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Batch ID</th><th>Type</th><th>Weight</th><th>Location</th><th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {batches.length > 0 ? batches.slice(-6).reverse().map((b) => (
                                    <tr key={b.id}>
                                        <td><Link to={`/batch/${b.id}`} className={styles.batchLink}>#{b.id}</Link></td>
                                        <td>{b.type}</td>
                                        <td>{b.weight} kg</td>
                                        <td>{b.location}</td>
                                        <td><span className={`${styles.badge} ${b.status === 'Sold' ? styles.badgeSold : styles.badgeLogged}`}>{b.status}</span></td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={5} className={styles.empty}>No batches logged yet — <Link to="/log-batch" className={styles.batchLink}>Log your first batch</Link></td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default Dashboard;
