import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getOrdersByBuyer, STATUS_COLORS } from '../services/orderService';
import { ShoppingBag, ChevronRight, PackageOpen } from 'lucide-react';
import styles from './OrderHistory.module.css';

export default function OrderHistory() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        setOrders(getOrdersByBuyer(user.uid));
    }, [user, navigate]);

    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <h1 className={styles.title}><ShoppingBag size={24} /> My Orders</h1>

                {orders.length === 0 ? (
                    <div className={styles.emptyState}>
                        <PackageOpen size={48} className={styles.emptyIcon} />
                        <h2>No orders yet</h2>
                        <p>Looks like you haven't placed any orders.</p>
                        <Link to="/marketplace" className={styles.shopBtn}>Start Shopping</Link>
                    </div>
                ) : (
                    <div className={styles.orderList}>
                        {orders.map(order => {
                            const sc = STATUS_COLORS[order.status] || { bg: '#eee', color: '#333' };
                            return (
                                <Link to={`/user-orders/${order.id}`} key={order.id} className={styles.orderCard}>
                                    <div className={styles.orderHeader}>
                                        <div className={styles.orderId}>Order #{order.id.slice(0, 10)}</div>
                                        <div className={styles.orderStatus} style={{ background: sc.bg, color: sc.color }}>
                                            {order.status.replace('_', ' ').toUpperCase()}
                                        </div>
                                    </div>
                                    <div className={styles.orderBody}>
                                        <div className={styles.productInfo}>
                                            <h3 className={styles.productName}>{order.productTitle}</h3>
                                            <p className={styles.productMeta}>Qty: {order.quantity} | Total: ₹{order.totalPrice.toLocaleString()}</p>
                                        </div>
                                        <div className={styles.dateInfo}>
                                            {new Date(order.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div className={styles.orderFooter}>
                                        <span>View Details</span>
                                        <ChevronRight size={16} />
                                    </div>
                                </Link>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
