/**
 * analyticsService.js — Sales Analytics, Charts, Rankings
 *
 * Reads from wool_orders and wool_products to compute analytics.
 */

const ORDERS_KEY = 'wool_orders';
const PRODUCTS_KEY = 'wool_products';

const getOrders = () => JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
const getProducts = () => JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');

const deliveredOrders = (producerId) =>
    getOrders().filter(o => o.producerId === producerId && o.status === 'delivered');

// ─── KPI Summary ───────────────────────────────────────────────────────────────
export const getProducerStats = (producerId) => {
    const orders = deliveredOrders(producerId);
    const allOrders = getOrders().filter(o => o.producerId === producerId);

    const totalRevenue = orders.reduce((s, o) => s + (o.totalPrice || 0), 0);
    const totalOrders = allOrders.length;
    const deliveredCount = orders.length;
    const avgOrderValue = deliveredCount > 0 ? Math.round(totalRevenue / deliveredCount) : 0;

    return { totalRevenue, totalOrders, deliveredCount, avgOrderValue };
};

// ─── Daily Sales — last N days ─────────────────────────────────────────────────
export const getDailySales = (producerId, days = 30) => {
    const orders = getOrders().filter(o => o.producerId === producerId && o.status === 'delivered');
    const result = [];
    const now = new Date();

    // Seed with demo data if no real orders
    const hasSeedData = orders.length > 0;
    const baseDate = new Date(now);

    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() - i);
        const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const dayStr = d.toISOString().split('T')[0];

        const dayOrders = orders.filter(o => o.createdAt.startsWith(dayStr));
        const dayRevenue = dayOrders.reduce((s, o) => s + (o.totalPrice || 0), 0);
        const dayCount = dayOrders.length;

        // Demo data if empty
        let revenue = dayRevenue, count = dayCount;
        if (!hasSeedData) {
            const seed = Math.sin(i * 0.7) * 8000 + Math.random() * 5000 + 3000;
            revenue = i % 7 === 0 ? 0 : Math.max(0, Math.round(seed));
            count = Math.floor(revenue / 1200);
        }

        result.push({ date: label, revenue, orders: count });
    }
    return result;
};

// ─── Monthly Sales — last N months ────────────────────────────────────────────
export const getMonthlySales = (producerId, months = 12) => {
    const orders = getOrders().filter(o => o.producerId === producerId && o.status === 'delivered');
    const result = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        const year = d.getFullYear();
        const month = d.getMonth();

        const mOrders = orders.filter(o => {
            const od = new Date(o.createdAt);
            return od.getFullYear() === year && od.getMonth() === month;
        });
        const revenue = mOrders.reduce((s, o) => s + (o.totalPrice || 0), 0);

        // Demo data if empty
        let finalRevenue = revenue;
        if (orders.length === 0) {
            const trend = (months - i) * 4000;
            finalRevenue = Math.max(0, Math.round(trend + Math.random() * 15000 - 2000));
        }

        result.push({ month: label, revenue: finalRevenue, orders: mOrders.length || Math.floor(finalRevenue / 3000) });
    }
    return result;
};

// ─── Best-Selling Products ─────────────────────────────────────────────────────
export const getBestSellers = (producerId, limit = 5) => {
    const orders = getOrders().filter(o => o.producerId === producerId && o.status === 'delivered');
    const products = getProducts().filter(p => p.producerId === producerId);

    const salesMap = {};
    orders.forEach(o => {
        if (!salesMap[o.productId]) salesMap[o.productId] = { units: 0, revenue: 0 };
        salesMap[o.productId].units += o.quantity;
        salesMap[o.productId].revenue += o.totalPrice;
    });

    const ranked = products.map(p => ({
        ...p,
        soldUnits: salesMap[p.id]?.units || p.totalSold || 0,
        soldRevenue: salesMap[p.id]?.revenue || p.totalRevenue || 0,
    })).sort((a, b) => b.soldRevenue - a.soldRevenue).slice(0, limit);

    return ranked;
};

// ─── Category Breakdown ────────────────────────────────────────────────────────
export const getCategoryBreakdown = (producerId) => {
    const orders = getOrders().filter(o => o.producerId === producerId && o.status === 'delivered');
    const map = {};
    orders.forEach(o => {
        const cat = o.productCategory || 'Other';
        map[cat] = (map[cat] || 0) + o.totalPrice;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
};

// ─── Revenue Trend (weekly) ───────────────────────────────────────────────────
export const getWeeklyRevenue = (producerId) => {
    const daily = getDailySales(producerId, 28);
    const weekly = [];
    for (let i = 0; i < 4; i++) {
        const week = daily.slice(i * 7, (i + 1) * 7);
        const total = week.reduce((s, d) => s + d.revenue, 0);
        weekly.push({ week: `Week ${i + 1}`, revenue: total });
    }
    return weekly;
};
