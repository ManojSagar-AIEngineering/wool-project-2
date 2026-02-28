/**
 * orderService.js — Order Management
 *
 * localStorage keys:
 *   wool_orders — array of order objects
 */

import { decrementStock, recordProductSale, getProductById } from './productService';
import { recordSale, processRefund } from './walletService';
import { generateAWB } from './shippingService';
import { dispatchMultiChannelAlert } from './notificationService';

const ORDERS_KEY = 'wool_orders';

const getOrders = () => JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
const saveOrders = (o) => localStorage.setItem(ORDERS_KEY, JSON.stringify(o));
const genId = () => `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export const ORDER_STATUSES = [
    'pending', 'confirmed', 'packed', 'shipped', 'delivered',
    'cancelled', 'return_requested', 'returned', 'refunded', 'disputed'
];

export const STATUS_COLORS = {
    pending: { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
    confirmed: { bg: 'rgba(92,143,219,0.12)', color: '#5C8FDB' },
    packed: { bg: 'rgba(59,130,246,0.12)', color: '#3B82F6' },
    shipped: { bg: 'rgba(156,39,176,0.12)', color: '#CE93D8' },
    delivered: { bg: 'rgba(76,175,80,0.12)', color: '#4CAF50' },
    cancelled: { bg: 'rgba(239,68,68,0.12)', color: '#ef4444' },
    return_requested: { bg: 'rgba(249,115,22,0.12)', color: '#f97316' },
    returned: { bg: 'rgba(107,114,128,0.12)', color: '#6b7280' },
    refunded: { bg: 'rgba(16,185,129,0.12)', color: '#10b981' },
    disputed: { bg: 'rgba(225,29,72,0.12)', color: '#e11d48' },
};

// ─── Create Order ──────────────────────────────────────────────────────────────
export const createOrder = (buyerId, buyerName, productId, quantity, shippingAddress, deliveryOpts = {}) => {
    const product = getProductById(productId);
    if (!product) return { success: false, error: 'Product not found.' };
    if (!product.isActive) return { success: false, error: 'Product is no longer available.' };
    if (product.stock < quantity) return { success: false, error: `Only ${product.stock} units available.` };

    const totalPrice = product.price * quantity;

    // Decrement stock
    const stockResult = decrementStock(productId, quantity);
    if (!stockResult.success) return { success: false, error: stockResult.error || 'Stock update failed.' };

    const order = {
        id: genId(),
        buyerId,
        buyerName: buyerName || 'Customer',
        producerId: product.producerId,
        productId,
        productTitle: product.title,
        productCategory: product.category,
        quantity,
        unitPrice: product.price,
        totalPrice,
        status: 'pending',
        shippingAddress: shippingAddress || '',
        trackingNote: '',

        // Advanced Shipping Props
        deliveryPartner: deliveryOpts.deliveryPartner || null,
        shippingSpeed: deliveryOpts.shippingSpeed || 'standard',
        estimatedDeliveryDate: deliveryOpts.estimatedDeliveryDate || null,
        partnerAWB: null, // Assigned on 'shipped'

        cancelReason: null,
        returnReason: null,
        disputeNotes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        statusHistory: [{ status: 'pending', date: new Date().toISOString(), note: 'Order placed successfully' }],
    };

    const orders = getOrders();
    orders.push(order);
    saveOrders(orders);
    return { success: true, order };
};

// ─── Read ──────────────────────────────────────────────────────────────────────
export const getAllOrders = () => getOrders().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const getOrdersByProducer = (producerId) =>
    getOrders().filter(o => o.producerId === producerId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const getOrdersByBuyer = (buyerId) =>
    getOrders().filter(o => o.buyerId === buyerId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const getOrderById = (orderId) => getOrders().find(o => o.id === orderId) || null;

// ─── Status Update ─────────────────────────────────────────────────────────────
export const updateOrderStatus = (orderId, newStatus, trackingNote = '') => {
    if (!ORDER_STATUSES.includes(newStatus)) return { success: false, error: 'Invalid status.' };

    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return { success: false, error: 'Order not found.' };

    const order = orders[idx];

    // On shipped -> generate AWB 
    if (newStatus === 'shipped' && !order.partnerAWB && order.deliveryPartner) {
        order.partnerAWB = generateAWB(order.deliveryPartner);
    }

    // On delivery → credit producer wallet + record product sale
    if (newStatus === 'delivered' && order.status !== 'delivered') {
        recordSale(order.producerId, order.totalPrice, orderId);
        recordProductSale(order.productId, order.quantity, order.totalPrice);
    }

    // On cancel → refund partial if was in flight; restore stock
    if (newStatus === 'cancelled' && order.status !== 'cancelled') {
        // Restore stock
        const prod = getProductById(order.productId);
        if (prod) {
            const prods = JSON.parse(localStorage.getItem('wool_products') || '[]');
            const pIdx = prods.findIndex(p => p.id === order.productId);
            if (pIdx !== -1) { prods[pIdx].stock += order.quantity; localStorage.setItem('wool_products', JSON.stringify(prods)); }
        }
    }

    const statusHistory = [...(order.statusHistory || [])];
    statusHistory.push({ status: newStatus, date: new Date().toISOString(), note: trackingNote });

    orders[idx] = {
        ...order,
        status: newStatus,
        trackingNote: trackingNote || order.trackingNote,
        updatedAt: new Date().toISOString(),
        statusHistory
    };
    saveOrders(orders);

    // Simulate Multi-Channel Push Notifications for critical status updates
    if (['packed', 'shipped', 'delivered'].includes(newStatus)) {
        // Find a mock phone number and email based on standard user info (these are usually from auth service, but we mock)
        const mockPhone = '+91 98765 43210';
        const mockEmail = 'customer@example.com';

        let title = `Order Update: #${orderId.slice(0, 6)}`;
        let msg = `Your order for ${order.productTitle} is now ${newStatus.toUpperCase()}`;

        if (newStatus === 'shipped') {
            msg += order.deliveryPartner ? ` via ${order.deliveryPartner}. AWB: ${order.partnerAWB}` : '.';
        }

        dispatchMultiChannelAlert(order.buyerId, { phone: mockPhone, email: mockEmail }, {
            inApp: { title, message: msg, type: newStatus === 'delivered' ? 'success' : 'info' },
            email: { subject: title, body: msg },
            sms: { text: msg }
        });
    }

    return { success: true, order: orders[idx] };
};

// ─── Advanced Order Actions ───────────────────────────────────────────────────

export const cancelOrder = (orderId, reason) => {
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) return { success: false, error: 'Order not found.' };
    if (!['pending', 'confirmed'].includes(order.status)) {
        return { success: false, error: 'Order cannot be cancelled at this stage.' };
    }

    order.cancelReason = reason;
    saveOrders(orders); // Save reason before running the status update

    // updateOrderStatus handles stock restoration and history padding
    return updateOrderStatus(orderId, 'cancelled', `Cancelled by user. Reason: ${reason}`);
};

export const requestReturn = (orderId, reason) => {
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) return { success: false, error: 'Order not found.' };
    if (order.status !== 'delivered') return { success: false, error: 'Only delivered orders can be returned.' };

    order.returnReason = reason;
    saveOrders(orders);

    return updateOrderStatus(orderId, 'return_requested', `Return requested. Reason: ${reason}`);
};

export const processReturnRequest = (orderId, action, producerNote = '') => {
    // action: 'approve' or 'reject'
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) return { success: false, error: 'Order not found.' };
    if (order.status !== 'return_requested') return { success: false, error: 'No active return request.' };

    if (action === 'approve') {
        const updateRes = updateOrderStatus(orderId, 'returned', `Return approved by producer: ${producerNote}`);
        if (updateRes.success) {
            // After returned, we automatically trigger refund
            processRefund(order.producerId, order.totalPrice, orderId);
            return updateOrderStatus(orderId, 'refunded', 'Refund processed successfully');
        }
        return updateRes;
    } else if (action === 'reject') {
        return updateOrderStatus(orderId, 'disputed', `Return rejected by producer: ${producerNote}. Raised for Admin review.`);
    }

    return { success: false, error: 'Invalid action.' };
};

export const resolveDispute = (orderId, decision, adminNote) => {
    // decision: 'refund_customer' or 'reject_return'
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) return { success: false, error: 'Order not found.' };
    if (order.status !== 'disputed') return { success: false, error: 'Order is not in dispute.' };

    order.disputeNotes = [...(order.disputeNotes || []), { author: 'Admin', note: adminNote, date: new Date().toISOString() }];
    saveOrders(orders);

    if (decision === 'refund_customer') {
        processRefund(order.producerId, order.totalPrice, orderId); // Clawback from producer
        updateOrderStatus(orderId, 'returned', `Admin Override: Return approved.`);
        return updateOrderStatus(orderId, 'refunded', `Admin Override: Refund processed. Note: ${adminNote}`);
    } else {
        // Admin sides with producer, order remains delivered
        return updateOrderStatus(orderId, 'delivered', `Admin Override: Return rejected. Note: ${adminNote}`);
    }
};

// ─── Seed Demo Orders ─────────────────────────────────────────────────────────
export const seedDemoOrders = (producerId, productIds) => {
    const existing = getOrders().filter(o => o.producerId === producerId);
    if (existing.length > 0) return;

    const now = Date.now();
    const demo = productIds.flatMap((pid, i) => {
        const prod = getProductById(pid);
        if (!prod) return [];
        const qty = i === 0 ? 5 : i === 1 ? 3 : 8;
        const price = prod.price * qty;
        return [{
            id: genId(), buyerId: `buyer_demo_${i}`,
            buyerName: ['Rahul Merchant', 'Ananya Exports', 'Textile Corp'][i % 3],
            producerId, productId: pid, productTitle: prod.title,
            productCategory: prod.category,
            quantity: qty, unitPrice: prod.price, totalPrice: price,
            status: ['delivered', 'shipped', 'pending'][i % 3],
            shippingAddress: ['Mumbai, MH', 'Bengaluru, KA', 'Hyderabad, TS'][i % 3],
            trackingNote: '',
            createdAt: new Date(now - (i + 1) * 5 * 86400000).toISOString(),
            updatedAt: new Date().toISOString(),
        }];
    });

    const all = getOrders();
    saveOrders([...all, ...demo]);
};
