import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
    Users, ShieldCheck, ShieldX, Shield, Clock, CheckCircle, XCircle,
    Search, Eye, RefreshCw, TrendingUp, UserCheck, FileSearch, PackageOpen, AlertTriangle,
    BarChart2, DollarSign, Image as ImageIcon, MessageSquareWarning, Megaphone, Target
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { getAllOrders, resolveDispute, STATUS_COLORS } from '../services/orderService';
import { getAllProducts, updateProduct, deleteProduct, restoreProduct } from '../services/productService';
import { getEffectiveStock } from '../services/productService';
import { getAllPages, updatePageContent } from '../services/cmsService';
import VerifiedBadge from '../components/VerifiedBadge';
import BackButton from '../components/BackButton';
import styles from './AdminPanel.module.css';

const KYC_STATUS_COLORS = { none: '#aaa', pending: '#F59E0B', approved: '#4CAF50', rejected: '#ef4444' };
const ROLE_COLORS = { admin: '#5C8FDB', producer: '#D87D4A', customer: '#9C27B0', buyer: '#9C27B0', farmer: '#D87D4A', cooperative: '#D87D4A' };

// Mock data for Growth Charts
const REVENUE_DATA = [
    { name: 'Jan', revenue: 4000, users: 240 },
    { name: 'Feb', revenue: 3000, users: 310 },
    { name: 'Mar', revenue: 5000, users: 380 },
    { name: 'Apr', revenue: 8780, users: 490 },
    { name: 'May', revenue: 11000, users: 620 },
    { name: 'Jun', revenue: 15400, users: 800 },
];

const AdminPanel = () => {
    const { user, approveKYC, rejectKYC, getAdminUsers, isAdmin, ROLES, blockUser, upgradeToProducer } = useAuth();
    const navigate = useNavigate();

    const [tab, setTab] = useState('overview');  // 'overview' | 'users' | 'kyc'
    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState('');
    const [selectedUser, setSelectedUser] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [processing, setProcessing] = useState(null);
    const [message, setMessage] = useState(null);
    const [allOrders, setAllOrders] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [disputeNote, setDisputeNote] = useState({});

    // CMS View States
    const [cmsPages, setCmsPages] = useState({});
    const [editingSlug, setEditingSlug] = useState(null);
    const [editingContent, setEditingContent] = useState('');

    useEffect(() => {
        if (!isAdmin) { navigate('/'); return; }
        const fetchAll = async () => {
            const adminUsers = await getAdminUsers();
            setUsers(adminUsers);
            setAllOrders(getAllOrders());
            setAllProducts(getAllProducts());
            setCmsPages(getAllPages());
        };
        fetchAll();
    }, [isAdmin]);

    if (!user || !isAdmin) return null;

    const refreshUsers = async () => {
        const adminUsers = await getAdminUsers();
        setUsers(adminUsers);
        setAllOrders(getAllOrders());
        setAllProducts(getAllProducts());
        setCmsPages(getAllPages());
    };

    const pendingKYC = users.filter(u => u.kycStatus === 'pending');
    const approvedKYC = users.filter(u => u.kycStatus === 'approved');
    const producers = users.filter(u => u.role === ROLES.PRODUCER || u.role === 'farmer' || u.role === 'cooperative');
    const customers = users.filter(u => u.role === ROLES.CUSTOMER || u.role === 'buyer');

    const filteredUsers = users.filter(u =>
        !search || u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.phone?.includes(search)
    );

    const handleApprove = async (targetUid) => {
        setProcessing(targetUid + '_approve');
        await new Promise(r => setTimeout(r, 700));
        const result = approveKYC(targetUid);
        setProcessing(null);
        if (result.success) {
            setMessage({ type: 'success', text: 'KYC approved! User is now verified.' });
            refreshUsers();
        } else {
            setMessage({ type: 'error', text: result.error });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const handleReject = async (targetUid) => {
        if (!rejectReason.trim()) { setMessage({ type: 'error', text: 'Please provide a rejection reason.' }); return; }
        setProcessing(targetUid + '_reject');
        await new Promise(r => setTimeout(r, 700));
        const result = rejectKYC(targetUid, rejectReason);
        setProcessing(null);
        if (result.success) {
            setMessage({ type: 'success', text: 'KYC rejected. User has been notified.' });
            setRejectReason('');
            setSelectedUser(null);
            refreshUsers();
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const handleDispute = async (orderId, decision) => {
        const note = disputeNote[orderId];
        if (!note || !note.trim()) { setMessage({ type: 'error', text: 'Please provide an admin note.' }); return; }
        setProcessing(orderId + '_' + decision);
        await new Promise(r => setTimeout(r, 600));

        const res = resolveDispute(orderId, decision, note);
        setProcessing(null);
        if (res.success) {
            setMessage({ type: 'success', text: `Dispute resolved.` });
            setDisputeNote(p => ({ ...p, [orderId]: '' }));
            refreshUsers();
        } else {
            setMessage({ type: 'error', text: res.error });
        }
        setTimeout(() => setMessage(null), 3500);
    };

    const handleBlockUser = async (targetUid, currentStatus) => {
        setProcessing(targetUid + '_block');
        await new Promise(r => setTimeout(r, 500));
        const res = blockUser(targetUid, !currentStatus);
        setProcessing(null);
        if (res.success) {
            setMessage({ type: 'success', text: `User ${!currentStatus ? 'blocked' : 'unblocked'}.` });
            refreshUsers();
        } else {
            setMessage({ type: 'error', text: res.error });
        }
        setTimeout(() => setMessage(null), 3500);
    };

    const handleUpgradeSeller = async (targetUid) => {
        setProcessing(targetUid + '_upgrade');
        await new Promise(r => setTimeout(r, 500));
        const res = upgradeToProducer(targetUid);
        setProcessing(null);
        if (res.success) {
            setMessage({ type: 'success', text: 'User upgraded to producer.' });
            refreshUsers();
        } else {
            setMessage({ type: 'error', text: res.error });
        }
        setTimeout(() => setMessage(null), 3500);
    };

    const handleToggleProductStatus = async (productId, producerId, isActive) => {
        setProcessing(productId + '_toggle');
        await new Promise(r => setTimeout(r, 400));
        let res;
        if (isActive) {
            res = deleteProduct(productId, producerId); // hides it
        } else {
            res = restoreProduct(productId, producerId);
        }
        setProcessing(null);
        if (res.success) {
            setMessage({ type: 'success', text: `Product ${isActive ? 'hidden' : 'restored'}.` });
            refreshUsers();
        } else {
            setMessage({ type: 'error', text: res.error || 'Failed to toggle product status' });
        }
        setTimeout(() => setMessage(null), 3500);
    };

    const handleCmsSave = async () => {
        if (!editingSlug) return;
        setProcessing('cms_save');
        await new Promise(r => setTimeout(r, 600)); // Simulate network
        const res = updatePageContent(editingSlug, editingContent);
        setProcessing(null);
        if (res.success) {
            setMessage({ type: 'success', text: `Page content updated successfully.` });
            setEditingSlug(null);
            refreshUsers();
        } else {
            setMessage({ type: 'error', text: res.error });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const disputedOrders = allOrders.filter(o => o.status === 'disputed');
    const totalRevenue = allOrders.filter(o => o.status !== 'cancelled' && o.status !== 'disputed' && o.status !== 'refunded')
        .reduce((acc, curr) => acc + (curr.totalPrice || 0), 0);

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                {/* Header */}
                <div className={styles.header}>
                    <div>
                        <BackButton fallbackPath="/" label="Back to Site" />
                        <h1 className={styles.title}><Shield size={26} /> Admin Panel</h1>
                        <p className={styles.subtitle}>Manage users, KYC verifications, and platform activity</p>
                    </div>
                    <button className={styles.refreshBtn} onClick={refreshUsers}>
                        <RefreshCw size={15} /> Refresh
                    </button>
                </div>

                {/* Message Toast */}
                {message && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className={`${styles.toast} ${styles[`toast_${message.type}`]}`}>
                        {message.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                        {message.text}
                    </motion.div>
                )}

                {/* Tabs */}
                <div className={styles.tabs}>
                    {[
                        ['overview', 'Analytics', BarChart2],
                        ['users', 'Users', Users],
                        ['products', 'Products', PackageOpen],
                        ['orders', `Orders${disputedOrders.length ? ` (${disputedOrders.length})` : ''}`, PackageOpen],
                        ['kyc', `KYC${pendingKYC.length ? ` (${pendingKYC.length})` : ''}`, FileSearch],
                        ['fraud', 'Fraud & Risk', Target],
                        ['complaints', 'Complaints', MessageSquareWarning],
                        ['cms', 'CMS Settings', Megaphone],
                    ].map(([id, label, Icon]) => (
                        <button key={id} className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`} onClick={() => setTab(id)}>
                            <Icon size={15} /> {label}
                        </button>
                    ))}
                </div>

                {/* Overview */}
                {tab === 'overview' && (
                    <div className={styles.overviewSection}>
                        <div className={styles.statsGrid}>
                            {[
                                { icon: DollarSign, label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString()}`, color: '#4CAF50' },
                                { icon: Users, label: 'Active Users', value: users.length, color: '#5C8FDB' },
                                { icon: PackageOpen, label: 'Total Orders', value: allOrders.length, color: '#9C27B0' },
                                { icon: UserCheck, label: 'Producers', value: producers.length, color: '#D87D4A' },
                                { icon: AlertTriangle, label: 'Disputes', value: disputedOrders.length, color: '#e11d48', urgent: disputedOrders.length > 0 },
                                { icon: Clock, label: 'Pending KYC', value: pendingKYC.length, color: '#F59E0B', urgent: pendingKYC.length > 0 },
                            ].map((stat, i) => (
                                <motion.div key={i} className={`${styles.statCard} ${stat.urgent ? styles.statUrgent : ''}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                                    <stat.icon size={22} style={{ color: stat.color }} />
                                    <div className={styles.statValue}>{stat.value}</div>
                                    <div className={styles.statLabel}>{stat.label}</div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Charts Area */}
                        <div className={styles.chartsGrid}>
                            {/* Revenue Chart */}
                            <div className={styles.chartCard}>
                                <h3 className={styles.chartTitle}>Revenue Growth</h3>
                                <div className={styles.chartWrap}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={REVENUE_DATA} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#4CAF50" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#4CAF50" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={val => `₹${val}`} />
                                            <RechartsTooltip
                                                contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }}
                                                itemStyle={{ color: '#4CAF50' }}
                                            />
                                            <Area type="monotone" dataKey="revenue" stroke="#4CAF50" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Users Chart */}
                            <div className={styles.chartCard}>
                                <h3 className={styles.chartTitle}>Active Users</h3>
                                <div className={styles.chartWrap}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={REVENUE_DATA} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                            <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                                            <RechartsTooltip
                                                contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }}
                                                itemStyle={{ color: '#5C8FDB' }}
                                                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                            />
                                            <Bar dataKey="users" fill="#5C8FDB" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Users Table */}
                {tab === 'users' && (
                    <div className={styles.section}>
                        <div className={styles.searchBar}>
                            <Search size={16} />
                            <input
                                className={styles.searchInput}
                                placeholder="Search by name, email or phone..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                        <div className={styles.tableWrap}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Role</th>
                                        <th>KYC Status</th>
                                        <th>Verified</th>
                                        <th>Joined</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map(u => (
                                        <tr key={u.uid}>
                                            <td>
                                                <div className={styles.userCell}>
                                                    <img src={u.photoURL} alt="" className={styles.userAvatar} />
                                                    <div>
                                                        <div className={styles.userName}>{u.name} {u.isVerified && <VerifiedBadge size="sm" />}</div>
                                                        <div className={styles.userEmail}>{u.email || u.phone}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td><span className={styles.roleBadge} style={{ borderColor: ROLE_COLORS[u.role] || '#aaa', color: ROLE_COLORS[u.role] || '#aaa' }}>{u.role}</span></td>
                                            <td><span className={styles.kycBadge} style={{ color: KYC_STATUS_COLORS[u.kycStatus] }}>{u.kycStatus}</span></td>
                                            <td>{u.isVerified ? <CheckCircle size={16} color="#4CAF50" /> : <XCircle size={16} color="#666" />}</td>
                                            <td className={styles.dateCell}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    <button
                                                        className={styles.actionBtn}
                                                        onClick={() => handleBlockUser(u.uid, u.isBlocked)}
                                                        disabled={!!processing || u.uid === user.uid}
                                                        style={{ color: u.isBlocked ? '#4CAF50' : '#ef4444' }}
                                                    >
                                                        {processing === u.uid + '_block' ? '...' : (u.isBlocked ? 'Unblock' : 'Block')}
                                                    </button>

                                                    {u.role !== ROLES.PRODUCER && u.role !== ROLES.ADMIN && u.kycStatus === 'approved' && (
                                                        <button
                                                            className={styles.actionBtn}
                                                            onClick={() => handleUpgradeSeller(u.uid)}
                                                            disabled={!!processing}
                                                            style={{ color: '#D87D4A' }}
                                                        >
                                                            {processing === u.uid + '_upgrade' ? '...' : 'Make Seller'}
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* KYC Review */}
                {tab === 'kyc' && (
                    <div className={styles.section}>
                        {pendingKYC.length === 0 ? (
                            <div className={styles.emptyState}>
                                <CheckCircle size={54} color="#4CAF50" />
                                <h3>All caught up!</h3>
                                <p>No pending KYC submissions to review.</p>
                            </div>
                        ) : (
                            <div className={styles.kycList}>
                                {pendingKYC.map(u => (
                                    <motion.div key={u.uid} className={styles.kycCard} layout>
                                        <div className={styles.kycCardHeader}>
                                            <img src={u.photoURL} alt="" className={styles.kycAvatar} />
                                            <div className={styles.kycInfo}>
                                                <h3 className={styles.kycName}>{u.name}</h3>
                                                <p className={styles.kycEmail}>{u.email} · {u.phone}</p>
                                                <p className={styles.kycDoc}>
                                                    <FileSearch size={13} />
                                                    {u.kycDocumentType || 'Unknown doc'} — <strong>{u.kycDocumentNumber}</strong>
                                                </p>
                                            </div>
                                            <div className={styles.kycTimestamp}>
                                                <Clock size={13} />
                                                {u.kycSubmittedAt ? new Date(u.kycSubmittedAt).toLocaleString() : '—'}
                                            </div>
                                        </div>

                                        {u.kycSelfieData && (
                                            <div className={styles.kycImages}>
                                                <div>
                                                    <p className={styles.kycImgLabel}>Selfie</p>
                                                    <img src={u.kycSelfieData} alt="Selfie" className={styles.kycImg} />
                                                </div>
                                                {u.kycDocumentData && (
                                                    <div>
                                                        <p className={styles.kycImgLabel}>Document</p>
                                                        <img src={u.kycDocumentData} alt="Document" className={styles.kycImg} />
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {selectedUser === u.uid && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className={styles.rejectBox}>
                                                <label className={styles.rejectLabel}>Rejection Reason</label>
                                                <textarea
                                                    className={styles.rejectInput}
                                                    placeholder="Explain why this KYC was rejected..."
                                                    value={rejectReason}
                                                    onChange={e => setRejectReason(e.target.value)}
                                                    rows={3}
                                                />
                                            </motion.div>
                                        )}

                                        <div className={styles.kycActions}>
                                            <button
                                                className={styles.approveBtn}
                                                disabled={!!processing}
                                                onClick={() => handleApprove(u.uid)}
                                            >
                                                {processing === u.uid + '_approve' ? 'Approving...' : <><ShieldCheck size={15} /> Approve</>}
                                            </button>
                                            {selectedUser === u.uid ? (
                                                <button className={styles.confirmRejectBtn} onClick={() => handleReject(u.uid)} disabled={!!processing}>
                                                    {processing === u.uid + '_reject' ? 'Rejecting...' : <><ShieldX size={15} /> Confirm Reject</>}
                                                </button>
                                            ) : (
                                                <button className={styles.rejectBtn} onClick={() => setSelectedUser(u.uid)}>
                                                    <ShieldX size={15} /> Reject
                                                </button>
                                            )}
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Orders & Disputes */}
                {tab === 'orders' && (
                    <div className={styles.section}>
                        <div className={styles.tableWrap}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Order ID</th>
                                        <th>Product</th>
                                        <th>Buyer & Producer</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allOrders.map(o => (
                                        <tr key={o.id} style={o.status === 'disputed' ? { backgroundColor: 'rgba(225,29,72,0.05)' } : {}}>
                                            <td className={styles.dateCell}>
                                                <strong>{o.id.slice(0, 10)}</strong><br />
                                                {new Date(o.createdAt).toLocaleDateString()}
                                            </td>
                                            <td>
                                                <strong>{o.productTitle}</strong><br />
                                                <span style={{ color: '#888' }}>Qty: {o.quantity} · ₹{o.totalPrice}</span>
                                            </td>
                                            <td>
                                                <span style={{ color: '#a0aec0', fontSize: '13px' }}>Buyer:</span> {o.buyerName}<br />
                                                <span style={{ color: '#a0aec0', fontSize: '13px' }}>Prod ID:</span> {o.producerId.slice(0, 8)}
                                            </td>
                                            <td>
                                                <span className={styles.kycBadge} style={{ background: STATUS_COLORS[o.status]?.bg, color: STATUS_COLORS[o.status]?.color }}>
                                                    {o.status.replace('_', ' ').toUpperCase()}
                                                </span>
                                            </td>
                                            <td>
                                                {o.status === 'disputed' && (
                                                    <div className={styles.disputeTools}>
                                                        <input
                                                            className={styles.rejectInput}
                                                            style={{ marginBottom: '8px', width: '100%', padding: '6px' }}
                                                            placeholder="Admin note..."
                                                            value={disputeNote[o.id] || ''}
                                                            onChange={e => setDisputeNote(p => ({ ...p, [o.id]: e.target.value }))}
                                                        />
                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                            <button
                                                                className={styles.approveBtn}
                                                                onClick={() => handleDispute(o.id, 'refund_customer')}
                                                                disabled={!!processing}>
                                                                {processing === o.id + '_refund_customer' ? 'Processing...' : 'Refund Customer'}
                                                            </button>
                                                            <button
                                                                className={styles.confirmRejectBtn}
                                                                onClick={() => handleDispute(o.id, 'reject_return')}
                                                                disabled={!!processing}>
                                                                {processing === o.id + '_reject_return' ? 'Processing...' : 'Side w/ Producer'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                                {o.status !== 'disputed' && (
                                                    <span style={{ color: '#666', fontSize: '13px' }}>No action required</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Global Products List */}
                {tab === 'products' && (
                    <div className={styles.section}>
                        <div className={styles.tableWrap}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Producer ID</th>
                                        <th>Status/Stock</th>
                                        <th>Price</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allProducts.map(p => (
                                        <tr key={p.id} style={!p.isActive ? { opacity: 0.6 } : {}}>
                                            <td>
                                                <div className={styles.userCell}>
                                                    {p.images?.[0] ? <img src={p.images[0]} alt="" className={styles.userAvatar} style={{ borderRadius: '6px' }} /> : <div className={styles.userAvatar} style={{ background: 'rgba(255,255,255,0.05)', display: 'grid', placeItems: 'center', borderRadius: '6px' }}><ImageIcon size={14} color="#888" /></div>}
                                                    <div>
                                                        <div className={styles.userName}>{p.title}</div>
                                                        <div className={styles.userEmail}>{p.category}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className={styles.dateCell}>{p.producerId.slice(0, 10)}...</td>
                                            <td>
                                                <span className={styles.kycBadge} style={{ color: p.isActive ? '#4CAF50' : '#ef4444' }}>
                                                    {p.isActive ? 'Active' : 'Hidden'}
                                                </span>
                                                <br />
                                                <span style={{ fontSize: '11px', color: '#888' }}>Stock: {getEffectiveStock(p)}</span>
                                            </td>
                                            <td><strong>₹{p.price}</strong>/{p.unit}</td>
                                            <td>
                                                <button
                                                    className={styles.actionBtn}
                                                    onClick={() => handleToggleProductStatus(p.id, p.producerId, p.isActive)}
                                                    disabled={!!processing}
                                                    style={{ color: p.isActive ? '#ef4444' : '#4CAF50' }}
                                                >
                                                    {processing === p.id + '_toggle' ? '...' : (p.isActive ? 'Hide Product' : 'Restore')}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Advanced Admin Tools (Mocks) */}
                {tab === 'fraud' && (
                    <div className={styles.section}>
                        <div className={styles.emptyState}>
                            <Target size={54} color="#e11d48" />
                            <h3>Fraud Detection</h3>
                            <p>No high-risk activities detected. AI is monitoring IP patterns and sudden bulk purchasing.</p>
                        </div>
                    </div>
                )}

                {tab === 'complaints' && (
                    <div className={styles.section}>
                        <div className={styles.emptyState}>
                            <CheckCircle size={54} color="#4CAF50" />
                            <h3>Zero Active Complaints</h3>
                            <p>All customer reported issues have been resolved.</p>
                        </div>
                    </div>
                )}

                {tab === 'cms' && (
                    <div className={styles.section}>
                        <div className={styles.kycCard}>
                            <div className={styles.kycCardHeader}>
                                <Megaphone size={32} color="#D87D4A" style={{ flexShrink: 0 }} />
                                <div>
                                    <h3 className={styles.kycName}>Legal & Policy Pages</h3>
                                    <p className={styles.kycEmail}>Manage standard Terms of Service, Privacy Policies, and generic text for all clients globally using Markdown.</p>
                                </div>
                            </div>

                            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {Object.entries(cmsPages).map(([slug, data]) => (
                                    <div key={slug} style={{ border: '1px solid var(--border)', padding: '16px', borderRadius: '12px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div>
                                                <h4 style={{ color: 'var(--text)', margin: '0 0 4px 0', fontSize: '15px' }}>{data.title}</h4>
                                                <div style={{ fontSize: '12px', color: '#888' }}>Path: <span style={{ color: '#5C8FDB' }}>/{slug}</span></div>
                                            </div>
                                            <button
                                                className={styles.approveBtn}
                                                onClick={() => {
                                                    setEditingSlug(slug);
                                                    setEditingContent(data.content);
                                                }}
                                            >
                                                Edit Content
                                            </button>
                                        </div>

                                        {editingSlug === slug && (
                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} style={{ marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '16px' }}>
                                                <label className={styles.rejectLabel}>Markdown Content</label>
                                                <textarea
                                                    className={styles.rejectInput}
                                                    value={editingContent}
                                                    onChange={e => setEditingContent(e.target.value)}
                                                    rows={15}
                                                    style={{ fontFamily: 'monospace', fontSize: '13px', lineHeight: '1.5' }}
                                                />
                                                <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                                                    <button
                                                        className={styles.confirmRejectBtn}
                                                        onClick={() => setEditingSlug(null)}
                                                        disabled={!!processing}
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        className={styles.approveBtn}
                                                        onClick={handleCmsSave}
                                                        disabled={!!processing}
                                                    >
                                                        {processing === 'cms_save' ? 'Saving...' : 'Publish Changes'}
                                                    </button>
                                                </div>
                                            </motion.div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// Needed for stats grid
const ShoppingBag = ({ size, style }) => <Users size={size} style={style} />;

export default AdminPanel;
