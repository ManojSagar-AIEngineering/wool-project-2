import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BarChart2, TrendingUp, ShoppingCart, Star, Package } from 'lucide-react';
import {
    getProducerStats, getDailySales, getMonthlySales,
    getBestSellers, getCategoryBreakdown
} from '../services/analyticsService';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import styles from './SalesAnalytics.module.css';

const COLORS = ['#D87D4A', '#5C8FDB', '#4CAF50', '#F59E0B', '#CE93D8', '#F06292'];

const fmt = (v) => v >= 1000 ? `₹${(v / 1000).toFixed(1)}k` : `₹${v}`;

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8, padding: '10px 14px' }}>
            <p style={{ color: '#aaa', fontSize: 12, marginBottom: 4 }}>{label}</p>
            {payload.map((p, i) => <p key={i} style={{ color: p.color, fontSize: 14, fontWeight: 600 }}>₹{(p.value || 0).toLocaleString()}</p>)}
        </div>
    );
};

const SalesAnalytics = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState({});
    const [daily, setDaily] = useState([]);
    const [monthly, setMonthly] = useState([]);
    const [bestSell, setBestSell] = useState([]);
    const [catData, setCatData] = useState([]);
    const [range, setRange] = useState(30);

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        const uid = user.uid;
        setStats(getProducerStats(uid));
        setDaily(getDailySales(uid, range));
        setMonthly(getMonthlySales(uid));
        setBestSell(getBestSellers(uid));
        setCatData(getCategoryBreakdown(uid));
    }, [user, range]);

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.header}>
                    <h1 className={styles.title}><BarChart2 size={24} /> Sales Analytics</h1>
                    <Link to="/producer" className={styles.backBtn}>← Hub</Link>
                </div>

                {/* KPI Row */}
                <div className={styles.kpiRow}>
                    {[
                        { label: 'Total Revenue', value: `₹${(stats.totalRevenue || 0).toLocaleString()}`, icon: TrendingUp, color: '#4CAF50' },
                        { label: 'Total Orders', value: stats.totalOrders || 0, icon: ShoppingCart, color: '#5C8FDB' },
                        { label: 'Delivered', value: stats.deliveredCount || 0, icon: Package, color: '#D87D4A' },
                        { label: 'Avg Order Value', value: `₹${(stats.avgOrderValue || 0).toLocaleString()}`, icon: Star, color: '#F59E0B' },
                    ].map((k, i) => (
                        <div key={i} className={styles.kpiCard}>
                            <k.icon size={20} style={{ color: k.color }} />
                            <div className={styles.kpiVal}>{k.value}</div>
                            <div className={styles.kpiLabel}>{k.label}</div>
                        </div>
                    ))}
                </div>

                {/* Daily Revenue Chart */}
                <div className={styles.chartCard}>
                    <div className={styles.chartHeader}>
                        <h3 className={styles.chartTitle}>Daily Revenue</h3>
                        <div className={styles.rangeRow}>
                            {[7, 14, 30].map(r => (
                                <button key={r} className={`${styles.rangeBtn} ${range === r ? styles.rangeActive : ''}`} onClick={() => setRange(r)}>
                                    {r}d
                                </button>
                            ))}
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={daily} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                            <defs>
                                <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#D87D4A" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#D87D4A" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="date" tick={{ fill: '#888', fontSize: 11 }} interval={Math.ceil(daily.length / 7) - 1} />
                            <YAxis tickFormatter={fmt} tick={{ fill: '#888', fontSize: 11 }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="revenue" stroke="#D87D4A" fill="url(#gradRev)" strokeWidth={2} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className={styles.twoCol}>
                    {/* Monthly Bar Chart */}
                    <div className={styles.chartCard}>
                        <div className={styles.chartHeader}>
                            <h3 className={styles.chartTitle}>Monthly Revenue (12 months)</h3>
                        </div>
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={monthly} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="month" tick={{ fill: '#888', fontSize: 11 }} />
                                <YAxis tickFormatter={fmt} tick={{ fill: '#888', fontSize: 11 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="revenue" fill="#5C8FDB" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Category Pie Chart */}
                    <div className={styles.chartCard}>
                        <div className={styles.chartHeader}><h3 className={styles.chartTitle}>Revenue by Category</h3></div>
                        {catData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={200}>
                                <PieChart>
                                    <Pie data={catData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                                        {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                    </Pie>
                                    <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.noData}>No category data yet</div>
                        )}
                    </div>
                </div>

                {/* Best Sellers Table */}
                <div className={styles.chartCard}>
                    <div className={styles.chartHeader}><h3 className={styles.chartTitle}>🏆 Best-Selling Products</h3></div>
                    <table className={styles.bsTable}>
                        <thead><tr><th>#</th><th>Product</th><th>Category</th><th>Units Sold</th><th>Revenue</th><th>Rating</th></tr></thead>
                        <tbody>
                            {bestSell.map((p, i) => (
                                <tr key={p.id} className={styles.bsRow}>
                                    <td><strong style={{ color: i < 3 ? ['#FFD700', '#C0C0C0', '#CD7F32'][i] : 'var(--text-muted)' }}>#{i + 1}</strong></td>
                                    <td className={styles.bsTitle}>{p.title}</td>
                                    <td className={styles.bsCat}>{p.category}</td>
                                    <td><strong>{p.soldUnits || 0}</strong> {p.unit}</td>
                                    <td><strong style={{ color: '#4CAF50' }}>₹{(p.soldRevenue || 0).toLocaleString()}</strong></td>
                                    <td>{'★'.repeat(Math.round(p.rating || 0))}<span style={{ color: 'var(--text-muted)' }}>{'☆'.repeat(5 - Math.round(p.rating || 0))}</span></td>
                                </tr>
                            ))}
                            {bestSell.length === 0 && <tr><td colSpan={6} className={styles.noData}>No sales data yet.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SalesAnalytics;
