import Order from '../models/Order.js';
import { processCommissionAndCredit } from './walletController.js';
import crypto from 'crypto';
import { externalKeys } from '../config/externalKeys.js';

// @desc    Handle Razorpay/Stripe Payment Webhooks
// @route   POST /api/webhooks/payment
// @access  Public (Secured via Signature Verification)
export const handlePaymentWebhook = async (req, res, next) => {
    try {
        // 1. Verify Webhook Signature (Crucial Security Step)
        // For Razorpay:
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'secret';
        const signature = req.headers['x-razorpay-signature'];

        const shasum = crypto.createHmac('sha256', webhookSecret);
        shasum.update(JSON.stringify(req.body));
        const digest = shasum.digest('hex');

        if (digest !== signature && process.env.NODE_ENV === 'production') {
            return res.status(400).json({ success: false, error: 'Invalid Signature' });
        }

        // 2. Process the Event
        const event = req.body.event;

        if (event === 'payment.captured') {
            const paymentEntity = req.body.payload.payment.entity;
            const orderId = paymentEntity.notes.orderId; // Requires sending orderId in notes during checkout

            // Find the physical order
            const order = await Order.findOne({ id: orderId });
            if (!order) return res.status(404).json({ success: false, error: 'Order not found for payment' });

            // 3. Mark Payment complete
            order.paymentStatus = 'completed';
            order.paymentTransactionId = paymentEntity.id;
            order.status = 'confirmed';
            await order.save();

            // 4. Distribute Commissions to Producers
            // Handling multi-producer cart logic
            const producersMap = {};
            order.items.forEach(item => {
                if (!producersMap[item.producerId]) producersMap[item.producerId] = 0;
                producersMap[item.producerId] += (item.priceAtPurchase * item.quantity);
            });

            for (const producerId of Object.keys(producersMap)) {
                await processCommissionAndCredit(producerId, order.id, producersMap[producerId]);
            }

            console.log(`✅ Webhook: Payment captured & routed for Order ${orderId}`);
        }

        // Return 200 OK so the gateway doesn't retry
        res.status(200).json({ success: true, received: true });

    } catch (error) {
        console.error('Webhook Error:', error);
        res.status(500).json({ success: false, error: 'Webhook processing failed' });
    }
};
