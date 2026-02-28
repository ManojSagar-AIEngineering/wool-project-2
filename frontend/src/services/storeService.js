/**
 * storeService.js — Producer Store Profiles, Ratings & Reviews
 *
 * localStorage keys:
 *   wool_stores  — map of { [producerId]: storeConfig }
 *   wool_ratings — array of rating objects
 */

const STORES_KEY = 'wool_stores';
const RATINGS_KEY = 'wool_ratings';

const getStoresData = () => JSON.parse(localStorage.getItem(STORES_KEY) || '{}');
const saveStores = (s) => localStorage.setItem(STORES_KEY, JSON.stringify(s));
const getRatings = () => JSON.parse(localStorage.getItem(RATINGS_KEY) || '[]');
const saveRatings = (r) => localStorage.setItem(RATINGS_KEY, JSON.stringify(r));
const genId = () => `rat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// ─── Store Config ─────────────────────────────────────────────────────────────
export const DEFAULT_STORE = (producerId, name) => ({
    producerId,
    storeName: `${name}'s Wool Store`,
    tagline: 'Premium wool directly from the farmer',
    aboutText: '',
    logoData: null,     // base64
    bannerData: null,     // base64
    primaryColor: '#D87D4A',
    isHeritageCertified: true, // Simulating that the producers have this badge
    socialLinks: { instagram: '', whatsapp: '', website: '' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
});

export const getStore = (producerId) => {
    const stores = getStoresData();
    return stores[producerId] || null;
};

export const getStores = () => getStoresData();

export const getOrCreateStore = (producerId, producerName = 'Producer') => {
    const stores = getStoresData();
    if (!stores[producerId]) {
        stores[producerId] = DEFAULT_STORE(producerId, producerName);
        saveStores(stores);
    }
    return stores[producerId];
};

export const saveStore = (producerId, updates) => {
    const stores = getStoresData();
    const existing = stores[producerId] || DEFAULT_STORE(producerId, 'Producer');
    // Strip protected fields
    const { producerId: _pid, createdAt: _ca, ...safe } = updates;
    stores[producerId] = { ...existing, ...safe, updatedAt: new Date().toISOString() };
    saveStores(stores);
    return { success: true, store: stores[producerId] };
};

// ─── Ratings & Reviews ────────────────────────────────────────────────────────
export const rateProduct = (raterId, raterName, producerId, productId, stars, comment) => {
    if (!stars || stars < 1 || stars > 5) return { success: false, error: 'Rating must be between 1 and 5.' };

    const ratings = getRatings();

    // One rating per user per product
    const existingIdx = ratings.findIndex(r => r.raterId === raterId && r.productId === productId);
    const newRating = {
        id: genId(), raterId, raterName: raterName || 'Customer',
        producerId, productId, stars, comment: comment?.trim() || '',
        createdAt: new Date().toISOString(),
    };

    if (existingIdx !== -1) {
        ratings[existingIdx] = { ...ratings[existingIdx], ...newRating };
    } else {
        ratings.push(newRating);
    }
    saveRatings(ratings);

    // Update product average rating
    updateProductRating(productId);

    return { success: true };
};

const updateProductRating = (productId) => {
    const ratings = getRatings().filter(r => r.productId === productId);
    if (ratings.length === 0) return;
    const avg = ratings.reduce((s, r) => s + r.stars, 0) / ratings.length;
    const prods = JSON.parse(localStorage.getItem('wool_products') || '[]');
    const idx = prods.findIndex(p => p.id === productId);
    if (idx !== -1) {
        prods[idx].rating = Math.round(avg * 10) / 10;
        prods[idx].reviewCount = ratings.length;
        localStorage.setItem('wool_products', JSON.stringify(prods));
    }
};

export const getProductReviews = (productId) =>
    getRatings()
        .filter(r => r.productId === productId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

export const getProducerRating = (producerId) => {
    const ratings = getRatings().filter(r => r.producerId === producerId);
    if (ratings.length === 0) return { avg: 0, count: 0, reviews: [] };
    const avg = ratings.reduce((s, r) => s + r.stars, 0) / ratings.length;
    return {
        avg: Math.round(avg * 10) / 10,
        count: ratings.length,
        reviews: ratings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    };
};

// ─── Seed Demo Ratings ─────────────────────────────────────────────────────────
export const seedDemoRatings = (producerId, productIds) => {
    const existing = getRatings().filter(r => r.producerId === producerId);
    if (existing.length > 0) return;

    const ratings = getRatings();
    const demos = [
        { raterId: 'buyer_demo_1', raterName: 'Rahul M.', stars: 5, comment: 'Excellent quality! Very soft and clean fiber.' },
        { raterId: 'buyer_demo_2', raterName: 'Ananya E.', stars: 4, comment: 'Good product, slightly coarser than expected but great value.' },
        { raterId: 'buyer_demo_3', raterName: 'Textile Corp', stars: 4, comment: 'Consistent quality across batches. Will order again.' },
        { raterId: 'buyer_demo_4', raterName: 'Priya T.', stars: 5, comment: 'Fastest delivery and perfect packaging.' },
    ];

    productIds.forEach((pid, pi) => {
        demos.slice(0, pi + 2).forEach((d, i) => {
            ratings.push({ id: genId(), producerId, productId: pid, ...d, createdAt: new Date(Date.now() - (i + 1) * 3 * 86400000).toISOString() });
        });
    });

    saveRatings(ratings);
    productIds.forEach(pid => updateProductRating(pid));
};
