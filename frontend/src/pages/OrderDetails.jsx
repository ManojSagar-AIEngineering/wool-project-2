import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getOrderById, cancelOrder, requestReturn, STATUS_COLORS, ORDER_STATUSES } from '../services/orderService';
import { getTrackingUpdates } from '../services/shippingService';
import { getOrCreateThread } from '../services/chatService';
import { ArrowLeft, CheckCircle2, XCircle, RefreshCw, AlertTriangle, Package, Truck, Info, MessageSquare } from 'lucide-react';
import BackButton from '../components/BackButton';
import styles from './OrderDetails.module.css';

export default function OrderDetails() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [actionReason, setActionReason] = useState('');
    const [actionType, setActionType] = useState(null); // 'cancel' | 'return'
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        const o = getOrderById(id);
        if (!o || o.buyerId !== user.uid) { navigate('/dashboard'); return; }
        setOrder(o);
    }, [id, user, navigate]);

    if (!order) return null;

    const sc = STATUS_COLORS[order.status] || { bg: '#eee', color: '#333' };

    const handleAction = async () => {
        if (!actionReason.trim()) {
            setFeedback({ text: 'Please provide a reason.', type: 'error' });
            return;
        }

        let res;
        if (actionType === 'cancel') {
            res = cancelOrder(order.id, actionReason);
        } else if (actionType === 'return') {
            res = requestReturn(order.id, actionReason);
        }

        if (res?.success) {
            setFeedback({ text: `Request submitted successfully.`, type: 'success' });
            setOrder(res.order);
            setActionType(null);
            setActionReason('');
        } else {
            setFeedback({ text: res?.error || 'Action failed.', type: 'error' });
        }
        setTimeout(() => setFeedback(null), 3500);
    };

    let trackingEvents = order.statusHistory || [];
    if (order.deliveryPartner && ['packed', 'shipped', 'delivered', 'return_requested'].includes(order.status)) {
        const timestamps = { created: order.createdAt };
        order.statusHistory.forEach(s => timestamps[s.status] = s.date);
        trackingEvents = getTrackingUpdates(order.status, order.deliveryPartner, timestamps);
    }

    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <div style={{ marginBottom: '16px' }}>
                    <BackButton fallbackPath="/user-orders" label="Back to Orders" />
                </div>

                <div className={styles.header}>
                    <h1 className={styles.title}>Order #{order.id.slice(0, 10)}</h1>
                    <span className={styles.statusBadge} style={{ background: sc.bg, color: sc.color }}>
                        {order.status.replace('_', ' ').toUpperCase()}
                    </span>
                </div>

                {feedback && <div className={`${styles.feedback} ${styles['fb_' + feedback.type]}`}>{feedback.text}</div>}

                {/* Tracking Progress */}
                <div className={styles.timelineCard}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 className={styles.cardTitle}>Order Tracking</h3>
                        {order.deliveryPartner && (
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Truck size={14} /> Shipped via {order.deliveryPartner}
                                {order.partnerAWB && <strong>(AWB: {order.partnerAWB})</strong>}
                            </span>
                        )}
                    </div>

                    <div className={styles.timeline}>
                        {trackingEvents.map((ev, i) => (
                            <div key={i} className={styles.timelineItem}>
                                <div className={styles.timelineIcon} style={{ background: STATUS_COLORS[ev.status]?.bg || '#444', color: STATUS_COLORS[ev.status]?.color || '#fff' }}>
                                    <CheckCircle2 size={16} />
                                </div>
                                <div className={styles.timelineContent}>
                                    <div className={styles.timelineStatus}>{ev.status.replace('_', ' ').toUpperCase()}</div>
                                    <div className={styles.timelineDate}>{new Date(ev.date).toLocaleString()}</div>
                                    {ev.location && <div className={styles.timelineNote} style={{ fontWeight: 500, opacity: 0.9, marginTop: '2px' }}><Info size={12} style={{ display: 'inline', marginRight: '4px' }} />{ev.location}</div>}
                                    {ev.note && <div className={styles.timelineNote}>{ev.note}</div>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className={styles.grid}>
                    <div className={styles.detailsCard}>
                        <h3 className={styles.cardTitle}>Item Details</h3>
                        <div className={styles.itemRow}>
                            <div>
                                <h4>{order.productTitle}</h4>
                                <p>Category: {order.productCategory}</p>
                            </div>
                            <div className={styles.itemTotals}>
                                <p>{order.quantity} x ₹{order.unitPrice.toLocaleString()}</p>
                                <strong>₹{order.totalPrice.toLocaleString()}</strong>
                            </div>
                        </div>
                    </div>

                    <div className={styles.detailsCard}>
                        <h3 className={styles.cardTitle}>Shipping Details</h3>
                        <p>{order.buyerName}</p>
                        <p>{order.shippingAddress}</p>
                    </div>
                </div>

                {/* Available Actions */}
                <div className={styles.actionsBox}>
                    {(!actionType && ['pending', 'confirmed'].includes(order.status)) && (
                        <button className={styles.dangerBtn} onClick={() => setActionType('cancel')}>
                            <XCircle size={16} /> Cancel Order
                        </button>
                    )}

                    {(!actionType && order.status === 'delivered') && (
                        <button className={styles.warningBtn} onClick={() => setActionType('return')}>
                            <RefreshCw size={16} /> Request Return
                        </button>
                    )}

                    {!actionType && (
                        <button className={styles.warningBtn} style={{ background: 'var(--primary)', color: 'white' }} onClick={() => {
                            getOrCreateThread(user.uid, order.producerId, order.id, 'producer');
                            navigate('/messages');
                        }}>
                            <MessageSquare size={16} /> Message Producer
                        </button>
                    )}

                    {actionType && (
                        <div className={styles.actionForm}>
                            <h3 className={styles.actionTitle}>
                                {actionType === 'cancel' ? 'Cancel Order' : 'Return Request'}
                            </h3>
                            <textarea
                                className={styles.actionInput}
                                placeholder="Please explain the reason..."
                                value={actionReason}
                                onChange={e => setActionReason(e.target.value)}
                                rows={3}
                            />
                            <div className={styles.actionFormKeys}>
                                <button className={styles.submitBtn} onClick={handleAction}>Submit Request</button>
                                <button className={styles.cancelFormBtn} onClick={() => { setActionType(null); setActionReason(''); }}>Abort</button>
                            </div>
                        </div>
                    )}

                    {order.status === 'cancelled' && <div className={styles.infoBanner}>Order cancelled: {order.cancelReason}</div>}
                    {order.status === 'return_requested' && <div className={styles.infoBanner}>Return requested: {order.returnReason}</div>}
                    {order.status === 'disputed' && <div className={styles.disputeBanner}><AlertTriangle size={16} /> Admin is reviewing this dispute.</div>}
                </div>
            </div>
        </div>
    );
}
