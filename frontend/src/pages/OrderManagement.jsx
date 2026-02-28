import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart, ChevronDown, CheckCircle, Truck, Package, Clock, XCircle, Loader, AlertTriangle, Printer, FastForward } from 'lucide-react';
import { getOrdersByProducer, updateOrderStatus, processReturnRequest, cancelOrder, ORDER_STATUSES, STATUS_COLORS } from '../services/orderService';
import styles from './OrderManagement.module.css';

const STATUS_ICONS = { pending: Clock, confirmed: CheckCircle, packed: Package, shipped: Truck, delivered: CheckCircle, return_requested: AlertTriangle, returned: XCircle, cancelled: XCircle, refunded: CheckCircle, disputed: AlertTriangle };
const NEXT_STATUS = { pending: 'confirmed', confirmed: 'packed', packed: 'shipped', shipped: 'delivered' };

const OrderManagement = () => {
    const { user, isProducer, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState({}); // { orderId: bool }
    const [feedback, setFeedback] = useState(null);
    const [note, setNote] = useState({}); // { orderId: string }

    const refresh = () => setOrders(getOrdersByProducer(user?.uid));

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        refresh();
    }, [user]);

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 3000); };

    const handleStatus = async (orderId, newStatus) => {
        setLoading(p => ({ ...p, [orderId]: true }));
        await new Promise(r => setTimeout(r, 600));

        // Handle cancellations
        if (newStatus === 'cancelled') {
            const res = cancelOrder(orderId, note[orderId] || 'Producer cannot fulfill this order');
            if (!res.success) { msg(res.error, 'error'); setLoading(p => ({ ...p, [orderId]: false })); return; }
            msg('Order cancelled automatically', 'error');
            refresh();
            setLoading(p => ({ ...p, [orderId]: false }));
            return;
        }

        const result = updateOrderStatus(orderId, newStatus, note[orderId] || '');
        setLoading(p => ({ ...p, [orderId]: false }));
        if (!result.success) { msg(result.error, 'error'); return; }
        refresh();
        if (newStatus === 'delivered') msg('Order delivered! Earnings credited to your wallet 💰');
        else msg(`Order marked as ${newStatus}.`);
        setNote(p => ({ ...p, [orderId]: '' }));
    };

    const handleReturn = async (orderId, action) => {
        setLoading(p => ({ ...p, [orderId]: true }));
        await new Promise(r => setTimeout(r, 600));
        const res = processReturnRequest(orderId, action, note[orderId] || '');
        setLoading(p => ({ ...p, [orderId]: false }));
        if (!res.success) { msg(res.error, 'error'); return; }

        msg(action === 'approve' ? 'Return approved and refunded.' : 'Return rejected (dispute raised)', action === 'approve' ? 'success' : 'error');
        refresh();
        setNote(p => ({ ...p, [orderId]: '' }));
    };

    const handlePrintLabel = (order) => {
        const printWindow = window.open('', '_blank');
        const awbText = order.partnerAWB ? `<p><strong>AWB / Tracking:</strong> ${order.partnerAWB}</p>` : '';
        const partnerText = order.deliveryPartner ? `<h3>SHIPPING VIA: ${order.deliveryPartner.toUpperCase()}</h3>` : '<h3>SHIPPING VIA: STANDARD</h3>';

        printWindow.document.write(`
            <html><head><title>Shipping Label</title>
            <style>body{font-family:sans-serif;padding:2rem} .box{border:2px solid #000;padding:1rem;width:400px;margin:0 auto} h1{margin:0 0 1rem}</style>
            </head><body>
            <div class="box">
                <h1>WOOLBAZAAR</h1>
                ${partnerText}
                <hr/>
                <h3>SHIP TO:</h3>
                <p><strong>${order.buyerName}</strong></p>
                <p>${order.shippingAddress}</p>
                <hr/>
                <p><strong>ORDER:</strong> #${order.id}</p>
                <p><strong>PRODUCT:</strong> ${order.productTitle} (Qty: ${order.quantity})</p>
                ${awbText}
            </div>
            <script>window.print(); window.close();</script>
            </body></html>
        `);
        printWindow.document.close();
    };

    const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);
    const counts = ORDER_STATUSES.reduce((acc, s) => { acc[s] = orders.filter(o => o.status === s).length; return acc; }, { all: orders.length });

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.header}>
                    <h1 className={styles.title}><ShoppingCart size={24} /> Order Management</h1>
                    <Link to="/producer" className={styles.backBtn}>← Hub</Link>
                </div>

                {feedback && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>
                        {feedback.text}
                    </motion.div>
                )}

                {/* Status Filter Tabs */}
                <div className={styles.filterTabs}>
                    <button className={`${styles.ftab} ${filter === 'all' ? styles.ftabActive : ''}`} onClick={() => setFilter('all')}>
                        All <span className={styles.badge}>{counts.all}</span>
                    </button>
                    {ORDER_STATUSES.map(s => (
                        <button key={s} className={`${styles.ftab} ${filter === s ? styles.ftabActive : ''}`}
                            onClick={() => setFilter(s)} style={filter === s ? { color: STATUS_COLORS[s]?.color } : {}}>
                            {s.charAt(0).toUpperCase() + s.slice(1)} {counts[s] > 0 && <span className={styles.badge}>{counts[s]}</span>}
                        </button>
                    ))}
                </div>

                {/* Order List */}
                <div className={styles.orderList}>
                    {filtered.length === 0 && (
                        <div className={styles.emptyState}><ShoppingCart size={48} /><p>No orders {filter !== 'all' ? `with status "${filter}"` : 'yet'}.</p></div>
                    )}
                    {filtered.map(order => {
                        const SIcon = STATUS_ICONS[order.status] || Clock;
                        const sc = STATUS_COLORS[order.status] || {};
                        const next = NEXT_STATUS[order.status];
                        return (
                            <motion.div key={order.id} className={styles.orderCard} layout>
                                <div className={styles.orderTop}>
                                    <div className={styles.orderMeta}>
                                        <span className={styles.orderId}>{order.id.slice(0, 12)}…</span>
                                        <span className={styles.orderDate}>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                    </div>
                                    <span className={styles.statusChip} style={{ background: sc.bg, color: sc.color }}>
                                        <SIcon size={13} /> {order.status}
                                    </span>
                                </div>
                                <div className={styles.orderBody}>
                                    <div className={styles.orderProduct}>
                                        <Package size={14} />
                                        <span><strong>{order.productTitle}</strong> × {order.quantity} {order.productCategory?.toLowerCase().includes('wool') ? 'kg' : 'units'}</span>
                                    </div>
                                    <div className={styles.orderBuyer}>
                                        <span>👤 {order.buyerName}</span>
                                        {order.shippingAddress && <span>📍 {order.shippingAddress}</span>}
                                    </div>
                                    <div className={styles.orderTotal}>
                                        <span className={styles.totalLabel}>Order Total</span>
                                        <span className={styles.totalVal}>₹{order.totalPrice.toLocaleString()}</span>
                                    </div>
                                    {order.deliveryPartner && (
                                        <div className={styles.orderTotal} style={{ marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                                            <span className={styles.totalLabel}>Delivery</span>
                                            <span className={styles.totalVal} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Truck size={14} /> {order.deliveryPartner}</span>
                                        </div>
                                    )}
                                </div>
                                {/* Tracking Note Input */}
                                {['pending', 'confirmed', 'packed', 'shipped', 'return_requested'].includes(order.status) && (
                                    <div className={styles.noteField}>
                                        <input className={styles.trackNote} placeholder="Add a note (optional)…" value={note[order.id] || ''} onChange={e => setNote(p => ({ ...p, [order.id]: e.target.value }))} />
                                    </div>
                                )}
                                {order.trackingNote && <p className={styles.existingNote}>📝 {order.trackingNote}</p>}
                                {order.returnReason && order.status === 'return_requested' && <p className={styles.existingNote}>🔙 <strong>Return Reason:</strong> {order.returnReason}</p>}

                                {/* Actions */}
                                <div className={styles.orderActions}>
                                    {next && (
                                        <button className={styles.primaryAction} onClick={() => handleStatus(order.id, next)} disabled={loading[order.id]}>
                                            {loading[order.id] ? <Loader size={14} className={styles.spin} /> : null}
                                            {next === 'confirmed' ? '✅ Accept Order' : next === 'packed' ? '📦 Mark Packed' : next === 'shipped' ? '🚚 Mark Shipped' : '🏠 Mark Delivered'}
                                        </button>
                                    )}

                                    {order.status === 'pending' && (
                                        <button className={styles.cancelAction} onClick={() => handleStatus(order.id, 'cancelled')} disabled={loading[order.id]}>
                                            Decline Order
                                        </button>
                                    )}

                                    {order.status === 'return_requested' && (
                                        <>
                                            <button className={styles.primaryAction} onClick={() => handleReturn(order.id, 'approve')} disabled={loading[order.id]}>Approve Return (Refund)</button>
                                            <button className={styles.cancelAction} onClick={() => handleReturn(order.id, 'reject')} disabled={loading[order.id]}>Reject Return (Dispute)</button>
                                        </>
                                    )}

                                    {['confirmed', 'packed', 'shipped'].includes(order.status) && (
                                        <button className={styles.printAction} onClick={() => handlePrintLabel(order)}>
                                            <Printer size={16} /> Print Label
                                        </button>
                                    )}
                                </div>
                                {order.status === 'delivered' && <div className={styles.deliveredNote}><CheckCircle size={14} /> Earnings credited to wallet</div>}
                                {order.status === 'refunded' && <div className={styles.deliveredNote}><CheckCircle size={14} /> Amount returned to customer</div>}

                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default OrderManagement;
