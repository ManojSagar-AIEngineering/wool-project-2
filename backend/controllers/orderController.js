import Order from '../models/Order.js';
import { deductStock } from './productController.js';

// @desc    Create new order (with atomic inventory deduction)
// @route   POST /api/orders
// @access  Private/Customer
export const createOrder = async (req, res, next) => {
    try {
        const {
            orderItems,
            shippingAddress,
            paymentMethod,
            totalPrice,
            shippingCost,
            tax,
            finalAmount
        } = req.body;

        if (orderItems && orderItems.length === 0) {
            return res.status(400).json({ success: false, error: 'No order items' });
        }

        // 1. Atomically deduct stock first (will throw Error if OOS)
        try {
            await deductStock(orderItems);
        } catch (stockError) {
            return res.status(400).json({ success: false, error: stockError.message });
        }

        // 2. Create the Order document
        const order = new Order({
            id: `ord_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            buyerId: req.user.id,
            buyerName: req.body.buyerName || 'Unknown',
            items: orderItems,
            shippingAddress,
            paymentMethod,
            totalPrice,
            shippingCost,
            tax,
            finalAmount,
            status: 'pending',
            paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending' // Online payments stay pending until webhook
        });

        const createdOrder = await order.save();
        res.status(201).json({ success: true, order: createdOrder });

    } catch (error) {
        next(error);
    }
};

// @desc    Get logged in user's orders
// @route   GET /api/orders/myorders
// @access  Private/Customer
export const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({ buyerId: req.user.id }).sort({ createdAt: -1 });
        res.json({ success: true, orders });
    } catch (error) {
        next(error);
    }
};

// @desc    Update order to delivered (Used by Producers or Admins)
// @route   PATCH /api/orders/:id/deliver
// @access  Private/Producer/Admin
export const updateOrderToDelivered = async (req, res, next) => {
    try {
        const order = await Order.findOne({ id: req.params.id });

        if (!order) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        order.status = 'delivered';
        const updatedOrder = await order.save();

        // NOTE: In a full event-driven system, saving status as 'delivered' 
        // would trigger an event here to notify `walletController` to pay the producer.

        res.json({ success: true, order: updatedOrder });
    } catch (error) {
        next(error);
    }
};
