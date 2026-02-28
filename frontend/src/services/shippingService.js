/**
 * Mock Service for Advanced Shipping & Delivery Integration
 */

export const PARTNERS = {
    SHIPROCKET: 'Shiprocket',
    DELHIVERY: 'Delhivery',
    INDIA_POST: 'India Post'
};

/**
 * Dynamically calculates shipping based on item quantity, weight profile, and speed.
 */
export const calculateShippingCost = (cartItems, speed = 'standard') => {
    let baseRate = speed === 'express' ? 120 : 50;

    let totalItems = 0;
    let volumetricMultiplier = 0;

    cartItems.forEach(item => {
        totalItems += item.quantity;
        // Mocking weight impact: heavier items cost more
        volumetricMultiplier += (item.price > 2000 ? 1.5 : 1) * item.quantity;
    });

    const cost = baseRate + (volumetricMultiplier * 15) + (totalItems > 5 ? 30 : 0);
    return Math.round(cost);
};

/**
 * Calculates Estimated Date of Arrival (ETA).
 */
export const estimateDeliveryDate = (speed = 'standard') => {
    const today = new Date();
    const daysToAdd = speed === 'express' ? 2 : 5;
    const etaDate = new Date(today.setDate(today.getDate() + daysToAdd));

    // Format to "Wed, Oct 24"
    return etaDate.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
};

/**
 * Assigns a delivery partner automatically. 
 * Realistically this checks API rate cards, but we'll mock it based on randomness + speed bias.
 */
export const assignDeliveryPartner = (speed = 'standard', pincode = null) => {
    if (speed === 'express') {
        return Math.random() > 0.3 ? PARTNERS.DELHIVERY : PARTNERS.SHIPROCKET;
    }

    const random = Math.random();
    if (random < 0.33) return PARTNERS.SHIPROCKET;
    if (random < 0.66) return PARTNERS.DELHIVERY;
    return PARTNERS.INDIA_POST;
};

/**
 * Generates an Airway Bill Number (Tracking Number) based on the assigned partner.
 */
export const generateAWB = (partner) => {
    const randStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    const dateStr = Date.now().toString().slice(-4);

    switch (partner) {
        case PARTNERS.SHIPROCKET: return `SR-${randStr}-${dateStr}`;
        case PARTNERS.DELHIVERY: return `DEL-${dateStr}${randStr}`;
        case PARTNERS.INDIA_POST: return `IN${randStr}${dateStr}IN`;
        default: return `TRK-${randStr}`;
    }
};

/**
 * Generates realistic tracking nodes chronologically leading up to the current state.
 * @param {string} orderStatus - e.g. 'pending', 'packed', 'shipped', 'delivered'
 * @param {string} partner - e.g. 'Delhivery'
 */
export const getTrackingUpdates = (orderStatus, partner, timestamps) => {
    const events = [];

    // Safe timestamp generator fallback
    const tsAtDayOffset = (offset) => {
        const d = new Date(timestamps.created || new Date());
        d.setDate(d.getDate() + offset);
        return d.toISOString();
    };

    // 1. Order Placed Event
    if (orderStatus !== 'cancelled') {
        events.push({
            status: 'confirmed',
            location: 'Seller Facility',
            note: 'Order details received by seller.',
            date: timestamps.confirmed || tsAtDayOffset(0)
        });
    }

    if (['packed', 'shipped', 'delivered'].includes(orderStatus)) {
        events.push({
            status: 'packed',
            location: 'Seller Facility',
            note: 'Shipment packed and ready for dispatch.',
            date: timestamps.packed || tsAtDayOffset(0.5)
        });
    }

    if (['shipped', 'delivered'].includes(orderStatus)) {
        events.push({
            status: 'shipped_hub',
            location: `${partner} origin drop-off`,
            note: `Shipment picked up by ${partner} logistics agent.`,
            date: timestamps.shipped || tsAtDayOffset(1)
        });

        events.push({
            status: 'in_transit',
            location: 'Transit Hub',
            note: 'Package arrived at regional sorting facility.',
            date: tsAtDayOffset(1.5)
        });

        events.push({
            status: 'out_for_delivery',
            location: 'Local Delivery Center',
            note: 'Package is out for delivery with courier.',
            date: timestamps.delivered ? new Date(new Date(timestamps.delivered).getTime() - 1000 * 60 * 60 * 4).toISOString() : tsAtDayOffset(2)
        });
    }

    if (orderStatus === 'delivered') {
        events.push({
            status: 'delivered',
            location: 'Customer Address',
            note: 'Shipment delivered successfully.',
            date: timestamps.delivered || tsAtDayOffset(2.5)
        });
    }

    return events.reverse(); // Reverse so newest is at the top conceptually in UI (if desired)
};
