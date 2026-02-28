import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
    productId: { type: String, required: true, ref: 'Product' },
    productTitle: { type: String, required: true },
    sku: { type: String },       // Selected SKU ID if variant
    color: { type: String },     // Variant specifier
    size: { type: String },      // Variant specifier
    quantity: { type: Number, required: true, min: 1 },
    priceAtPurchase: { type: Number, required: true },
    producerId: { type: String, required: true, ref: 'User' }
});

const orderSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true }, // Legacy ID migration
    buyerId: { type: String, required: true, ref: 'User' },
    buyerName: { type: String, required: true },

    // Due to marketplace architecture, an order may contain items from different producers natively.
    // However, our initial mock tied orders to a single producer. We support array here for cart extraction.
    items: [orderItemSchema],

    // Financials
    totalPrice: { type: Number, required: true },
    shippingCost: { type: Number, required: true },
    tax: { type: Number, default: 0 },
    finalAmount: { type: Number, required: true },

    paymentMethod: { type: String, required: true, enum: ['upi', 'card', 'netbanking', 'wallet', 'cod'] },
    paymentStatus: { type: String, required: true, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
    paymentTransactionId: { type: String },

    // Logistics
    shippingAddress: {
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        addressLine1: { type: String, required: true },
        addressLine2: { type: String },
        city: { type: String, required: true },
        state: { type: String, required: true },
        pincode: { type: String, required: true }
    },
    shippingSpeed: { type: String, default: 'standard' },
    trackingNumber: { type: String },
    deliveryPartner: { type: String },

    // Order Lifecycle
    status: {
        type: String,
        required: true,
        enum: ['pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'disputed', 'returned'],
        default: 'pending'
    },

    // Disputes & Notes
    adminNote: { type: String },
    cancelReason: { type: String }
}, {
    timestamps: true
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
