/**
 * reviewService.js — Centralized Review & Rating Engine
 *
 * Handles both Product Reviews and Producer (Store) Reviews.
 * Implements Fraud Detection (NLP simulation) and Verified Buyer checks.
 *
 * localStorage keys:
 *   wool_reviews — array of review objects
 */

import { getOrdersByBuyer } from './orderService';

const REVIEWS_KEY = 'wool_reviews';

const getReviews = () => JSON.parse(localStorage.getItem(REVIEWS_KEY) || '[]');
const saveReviews = (r) => localStorage.setItem(REVIEWS_KEY, JSON.stringify(r));
const genId = () => `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// --- Fraud Detection (NLP Simulation) ---
const BLACKLIST_WORDS = ['scam', 'spam', 'http://', 'https://', 'www.', '.com', 'fake', 'fraud', 'steal', 'idiot', 'stupid', 'fuck', 'shit'];

const runFraudDetection = (text) => {
    const lowerText = text.toLowerCase();
    for (const word of BLACKLIST_WORDS) {
        if (lowerText.includes(word)) {
            return {
                isFlagged: true,
                reason: `Your review was flagged by our automated systems for containing inappropriate content or suspicious links (Rule: ${word}).`
            };
        }
    }
    return { isFlagged: false };
};

// --- Verified Buyer Check ---
const checkVerifiedBuyer = (userId, targetId, type) => {
    const userOrders = getOrdersByBuyer(userId);
    if (type === 'product') {
        // Has the user actually received this product?
        return userOrders.some(o => o.productId === targetId && o.status === 'delivered');
    } else if (type === 'producer') {
        // Has the user actually received *any* product from this producer?
        return userOrders.some(o => o.producerId === targetId && o.status === 'delivered');
    }
    return false;
};

// --- Core API ---

/**
 * Add a new review.
 * @param {string} userId - ID of the user submitting the review.
 * @param {string} userName - Name of the user.
 * @param {string} userAvatarUrl - Optional avatar URL.
 * @param {string} targetId - ID of the Product or Producer being reviewed.
 * @param {string} type - 'product' or 'producer'.
 * @param {number} rating - 1 to 5.
 * @param {string} text - The review content.
 * @param {array} photos - Array of base64 strings or Object URLs representing uploaded photos.
 * @returns {object} { success: boolean, review?: object, error?: string }
 */
export const addReview = (userId, userName, userAvatarUrl, targetId, type, rating, text, photos = []) => {
    if (![1, 2, 3, 4, 5].includes(rating)) {
        return { success: false, error: 'Rating must be between 1 and 5 stars.' };
    }

    if (!text || text.trim().length < 10) {
        return { success: false, error: 'Review text must be at least 10 characters long.' };
    }

    // 1. Run Fraud/Spam Detection
    const fraudCheck = runFraudDetection(text);
    if (fraudCheck.isFlagged) {
        return { success: false, error: fraudCheck.reason };
    }

    const allReviews = getReviews();

    // 2. Prevent duplicate reviews (one active review per target per user allowed in this mock)
    // In a real app, they could review multiple times if they made multiple purchases, but we keep it simple.
    const existingIndex = allReviews.findIndex(r => r.userId === userId && r.targetId === targetId && r.type === type);

    // 3. Check for Verified Buyer Badge
    const isVerified = checkVerifiedBuyer(userId, targetId, type);

    const review = {
        id: existingIndex !== -1 ? allReviews[existingIndex].id : genId(),
        userId,
        userName,
        userAvatarUrl,
        targetId,
        type, // 'product' | 'producer'
        rating,
        text,
        photos, // array of image strings
        isVerified,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    if (existingIndex !== -1) {
        // Update existing review
        review.createdAt = allReviews[existingIndex].createdAt; // keep original creation date
        allReviews[existingIndex] = review;
    } else {
        // Add new review
        allReviews.push(review);
    }

    saveReviews(allReviews);
    return { success: true, review };
};

/**
 * Get all reviews for a specific product or producer.
 * @param {string} targetId - Product or Producer ID.
 * @param {string} type - 'product' or 'producer'.
 * @returns {array} Solted array of review objects (newest first).
 */
export const getTargetReviews = (targetId, type) => {
    return getReviews()
        .filter(r => r.targetId === targetId && r.type === type)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Get the aggregate rating data for a specific product or producer.
 * @param {string} targetId - Product or Producer ID.
 * @param {string} type - 'product' or 'producer'.
 * @returns {object} { average: number, count: number, distribution: object }
 */
export const getAggregateRating = (targetId, type) => {
    const reviews = getTargetReviews(targetId, type);
    const count = reviews.length;

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    if (count === 0) {
        return { average: 0, count: 0, distribution };
    }

    let sum = 0;
    reviews.forEach(r => {
        sum += r.rating;
        if (distribution[r.rating] !== undefined) {
            distribution[r.rating]++;
        }
    });

    return {
        average: Number((sum / count).toFixed(1)),
        count,
        distribution
    };
};

/**
 * Delete a review (for users managing their own reviews or admins).
 */
export const deleteReview = (reviewId) => {
    const all = getReviews();
    const filtered = all.filter(r => r.id !== reviewId);
    saveReviews(filtered);
    return { success: true };
};

// --- Initial Seed Function ---
export const seedDemoReviews = (productId, producerId) => {
    const all = getReviews();
    if (all.some(r => r.targetId === productId)) return; // Already seeded

    const now = Date.now();

    // Seed Product Reviews
    const demoProductReviews = [
        {
            id: genId(), userId: 'demo_user_1', userName: 'Anjali Desai', userAvatarUrl: '',
            targetId: productId, type: 'product', rating: 5,
            text: 'Absolutely fantastic quality! The wool is so soft and exactly as pictured. Will definitely buy again.',
            photos: [], isVerified: true, createdAt: new Date(now - 86400000 * 2).toISOString(), updatedAt: new Date(now - 86400000 * 2).toISOString()
        },
        {
            id: genId(), userId: 'demo_user_2', userName: 'Rahul Sharma', userAvatarUrl: '',
            targetId: productId, type: 'product', rating: 4,
            text: 'Good product, but the color was slightly darker than I expected. Still very usable for my project.',
            photos: [], isVerified: true, createdAt: new Date(now - 86400000 * 5).toISOString(), updatedAt: new Date(now - 86400000 * 5).toISOString()
        },
        {
            id: genId(), userId: 'demo_user_3', userName: 'Priya Patel', userAvatarUrl: '',
            targetId: productId, type: 'product', rating: 5,
            text: 'This is the best material I have worked with recently. Fast shipping too.',
            photos: [], isVerified: false, createdAt: new Date(now - 86400000 * 10).toISOString(), updatedAt: new Date(now - 86400000 * 10).toISOString()
        }
    ];

    // Seed Producer Reviews
    const demoProducerReviews = [
        {
            id: genId(), userId: 'demo_user_1', userName: 'Anjali Desai', userAvatarUrl: '',
            targetId: producerId, type: 'producer', rating: 5,
            text: 'Great seller! Communication was prompt and the items arrived quickly. Highly recommended.',
            photos: [], isVerified: true, createdAt: new Date(now - 86400000 * 2).toISOString(), updatedAt: new Date(now - 86400000 * 2).toISOString()
        }
    ];

    saveReviews([...all, ...demoProductReviews, ...demoProducerReviews]);
};
