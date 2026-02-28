import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { AlertTriangle, Package, Edit3, Save, RefreshCw } from 'lucide-react';
import { getProductsByProducer, updateStock, checkLowStock } from '../services/productService';
import styles from './InventoryManagement.module.css';

const STOCK_LEVEL = (p) => p.stock === 0 ? 'out' : p.stock <= p.lowStockThreshold ? 'low' : 'ok';

const InventoryManagement = () => {
    const { user, isProducer, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [editStock, setEditStock] = useState({}); // {id: newStockValue}
    const [editing, setEditing] = useState({}); // {id: bool}
    const [feedback, setFeedback] = useState(null);

    const refresh = () => setProducts(getProductsByProducer(user?.uid));
    useEffect(() => { if (!user) { navigate('/login'); return; } refresh(); }, [user]);

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 3000); };

    const startEdit = (p) => { setEditing(e => ({ ...e, [p.id]: true })); setEditStock(s => ({ ...s, [p.id]: p.stock })); };

    const saveStock = (p) => {
        const newVal = parseInt(editStock[p.id]);
        if (isNaN(newVal) || newVal < 0) { msg('Enter a valid stock count.', 'error'); return; }
        updateStock(p.id, user.uid, newVal);
        setEditing(e => ({ ...e, [p.id]: false }));
        refresh();
        msg(`Stock updated to ${newVal} for "${p.title}"`);
    };

    const lowStockItems = checkLowStock(user?.uid || '');
    const outItems = products.filter(p => p.stock === 0);

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.header}>
                    <h1 className={styles.title}><AlertTriangle size={22} /> Inventory Management</h1>
                    <div className={styles.headerRight}>
                        <button className={styles.refreshBtn} onClick={refresh}><RefreshCw size={14} /> Refresh</button>
                        <Link to="/producer" className={styles.backBtn}>← Hub</Link>
                    </div>
                </div>

                {feedback && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>{feedback.text}</motion.div>}

                {/* Alert Banners */}
                {outItems.length > 0 && (
                    <div className={`${styles.alertBanner} ${styles.alertOut}`}>
                        <AlertTriangle size={16} />
                        <strong>{outItems.length}</strong> product{outItems.length > 1 ? 's' : ''} out of stock: {outItems.map(p => p.title).join(', ')}
                    </div>
                )}
                {lowStockItems.filter(p => p.stock > 0).length > 0 && (
                    <div className={`${styles.alertBanner} ${styles.alertLow}`}>
                        <AlertTriangle size={16} />
                        <strong>{lowStockItems.filter(p => p.stock > 0).length}</strong> product{lowStockItems.filter(p => p.stock > 0).length > 1 ? 's' : ''} running low on stock
                    </div>
                )}

                {/* Stock Summary Cards */}
                <div className={styles.summaryGrid}>
                    {[
                        { label: 'Total Products', value: products.length, color: '#5C8FDB' },
                        { label: 'In Stock', value: products.filter(p => STOCK_LEVEL(p) === 'ok').length, color: '#4CAF50' },
                        { label: 'Low Stock', value: lowStockItems.filter(p => p.stock > 0).length, color: '#F59E0B' },
                        { label: 'Out of Stock', value: outItems.length, color: '#ef4444' },
                    ].map((s, i) => (
                        <div key={i} className={styles.summaryCard} style={{ borderTopColor: s.color }}>
                            <div className={styles.summaryVal} style={{ color: s.color }}>{s.value}</div>
                            <div className={styles.summaryLabel}>{s.label}</div>
                        </div>
                    ))}
                </div>

                {/* Inventory Table */}
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Category</th>
                                <th>Unit Price</th>
                                <th>Stock</th>
                                <th>Alert At</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map(p => {
                                const level = STOCK_LEVEL(p);
                                const isEditing = editing[p.id];
                                return (
                                    <tr key={p.id} className={`${styles.row} ${styles[`row_${level}`]}`}>
                                        <td>
                                            <div className={styles.productCell}>
                                                {p.images?.[0] ? <img src={p.images[0]} alt="" className={styles.productThumb} /> : <Package size={18} className={styles.productThumbIcon} />}
                                                <span>{p.title}</span>
                                            </div>
                                        </td>
                                        <td className={styles.muted}>{p.category}</td>
                                        <td>₹{p.price.toLocaleString()}/{p.unit}</td>
                                        <td>
                                            {isEditing ? (
                                                <input
                                                    type="number" min="0"
                                                    className={styles.stockInput}
                                                    value={editStock[p.id] ?? p.stock}
                                                    onChange={e => setEditStock(s => ({ ...s, [p.id]: e.target.value }))}
                                                    autoFocus
                                                />
                                            ) : (
                                                <strong style={{ color: level === 'out' ? '#ef4444' : level === 'low' ? '#F59E0B' : 'var(--text)' }}>
                                                    {p.stock} {p.unit}
                                                </strong>
                                            )}
                                        </td>
                                        <td className={styles.muted}>{p.lowStockThreshold} {p.unit}</td>
                                        <td>
                                            <span className={`${styles.levelChip} ${styles[`chip_${level}`]}`}>
                                                {level === 'ok' ? '✅ In Stock' : level === 'low' ? '⚠️ Low' : '🔴 Out'}
                                            </span>
                                        </td>
                                        <td>
                                            {isEditing ? (
                                                <button className={styles.saveBtn} onClick={() => saveStock(p)}><Save size={14} /> Save</button>
                                            ) : (
                                                <button className={styles.editBtn} onClick={() => startEdit(p)}><Edit3 size={14} /> Edit</button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {products.length === 0 && <div className={styles.emptyState}><Package size={40} /><p>No products in inventory. <Link to="/products">Add products →</Link></p></div>}
                </div>
            </div>
        </div>
    );
};

export default InventoryManagement;
