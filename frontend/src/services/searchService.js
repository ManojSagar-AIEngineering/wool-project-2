/**
 * searchService.js — Advanced Search, Filtering, and Smart Recommendations
 *
 * Uses productService to read data. Handles:
 * - Full-text keyword search and auto-suggestions
 * - Filtering (price, rating, location, category)
 * - AI Recommendations (mock logic based on user history)
 * - Trending & Related Products
 */

import { getAllActiveProducts } from './productService';
import { getWallets } from './walletService';
import { getStores } from './storeService';

const VIEWS_KEY = 'wool_user_views';

const getViews = () => JSON.parse(localStorage.getItem(VIEWS_KEY) || '{}');
const saveViews = (v) => localStorage.setItem(VIEWS_KEY, JSON.stringify(v));

// ─── 1. Search & Filtering ───────────────────────────────────────────────────
export const searchProducts = (query = '', filters = {}) => {
    let results = getAllActiveProducts();

    if (query) {
        const q = query.toLowerCase();
        results = results.filter(p =>
            p.title.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q) ||
            p.tags?.some(t => t.toLowerCase().includes(q)) ||
            (p.category || '').toLowerCase().includes(q)
        );
    }

    if (filters.category && filters.category !== 'All') {
        results = results.filter(p => p.category === filters.category);
    }

    if (filters.minPrice) {
        results = results.filter(p => p.price >= parseFloat(filters.minPrice));
    }

    if (filters.maxPrice) {
        results = results.filter(p => p.price <= parseFloat(filters.maxPrice));
    }

    if (filters.minRating) {
        results = results.filter(p => p.rating >= parseFloat(filters.minRating));
    }

    // Filter by producer location/name involves joining store data
    if (filters.producer || filters.location) {
        const stores = getStores();
        results = results.filter(p => {
            const store = stores[p.producerId];
            if (!store) return false;

            const matchName = filters.producer ? store.storeName.toLowerCase().includes(filters.producer.toLowerCase()) : true;
            // Assuming we added a region/location to store in the future, or we mock it for demo
            // For now, if location is requested, we filter matching storeName or tagline as a proxy
            const matchLoc = filters.location ?
                (store.storeName.toLowerCase().includes(filters.location.toLowerCase()) ||
                    (store.tagline || '').toLowerCase().includes(filters.location.toLowerCase()))
                : true;

            return matchName && matchLoc;
        });
    }

    // Sort options: relevance (default), price-low, price-high, rating, newest
    switch (filters.sortBy) {
        case 'price-low': results.sort((a, b) => a.price - b.price); break;
        case 'price-high': results.sort((a, b) => b.price - a.price); break;
        case 'rating': results.sort((a, b) => b.rating - a.rating); break;
        case 'newest': results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break;
        default:           /* keep natural order (often best match if we scored it, but we filtered) */ break;
    }

    return results;
};

// Returns an array of suggestion strings based on prefix match
export const getSearchSuggestions = (query = '') => {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase();

    // Suggest product titles
    const prods = getAllActiveProducts()
        .filter(p => p.title.toLowerCase().includes(q))
        .slice(0, 4)
        .map(p => ({ text: p.title, type: 'product' }));

    // Extract unique tags that match
    const allTags = new Set();
    getAllActiveProducts().forEach(p => p.tags?.forEach(t => allTags.add(t.toLowerCase())));
    const tags = Array.from(allTags)
        .filter(t => t.includes(q))
        .slice(0, 3)
        .map(t => ({ text: t, type: 'tag' }));

    return [...tags, ...prods];
};

// ─── 2. View History ────────────────────────────────────────────────────────

// Records a view event for a user
export const recordProductView = (userId, productId) => {
    if (!userId) return;
    const views = getViews();
    if (!views[userId]) views[userId] = [];

    // Remove if already exists so we can bump it to front
    views[userId] = views[userId].filter(id => id !== productId);
    views[userId].unshift(productId);

    // Keep only last 20
    if (views[userId].length > 20) views[userId] = views[userId].slice(0, 20);

    saveViews(views);
};

// ─── 3. Smart Rails (Recommendations) ───────────────────────────────────────

export const getTrendingProducts = (limit = 6) => {
    // Trending = high totalSold and high rating
    const active = getAllActiveProducts();
    return active
        .sort((a, b) => {
            const scoreA = (a.totalSold * 2) + Math.pow(a.rating * 10, 2);
            const scoreB = (b.totalSold * 2) + Math.pow(b.rating * 10, 2);
            return scoreB - scoreA;
        })
        .slice(0, limit);
};

export const getRecentlyViewed = (userId, limit = 6) => {
    if (!userId) return [];
    const viewIds = getViews()[userId] || [];
    const active = getAllActiveProducts();

    // Map ids back to products, ensuring they still exist/are active
    const result = viewIds.map(id => active.find(p => p.id === id)).filter(Boolean);
    return result.slice(0, limit);
};

// Simulated AI Recommendations
export const getRecommendedForYou = (userId, limit = 6) => {
    const active = getAllActiveProducts();
    if (!userId) {
        // Fallback to highest rated if no user context
        return [...active].sort((a, b) => b.rating - a.rating).slice(0, limit);
    }

    // Simple "AI" mock: Build a profile of favorite categories based on recent views
    const recent = getRecentlyViewed(userId, 10);
    if (recent.length === 0) {
        return [...active].sort((a, b) => b.rating - a.rating).slice(0, Math.max(limit, 6));
    }

    const catCounts = {};
    recent.forEach(p => { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });

    // Get top 2 categories
    const sortedCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    const topCats = sortedCats.slice(0, 2);

    // Recommend highly-rated products from top categories that haven't been viewed recently
    const recentIds = new Set(recent.map(p => p.id));

    const recs = active.filter(p => !recentIds.has(p.id) && topCats.includes(p.category));
    recs.sort((a, b) => b.rating - a.rating);

    // Pad with general trending if we don't have enough
    if (recs.length < limit) {
        const trending = getTrendingProducts(limit * 2).filter(p => !recentIds.has(p.id));
        recs.push(...trending);
    }

    // Deduplicate
    const unique = [];
    const seen = new Set();
    for (const p of recs) {
        if (!seen.has(p.id)) { seen.add(p.id); unique.push(p); }
        if (unique.length >= limit) break;
    }

    return unique;
};

export const getRelatedProducts = (productId, limit = 4) => {
    const active = getAllActiveProducts();
    const target = active.find(p => p.id === productId);
    if (!target) return [];

    // Score products based on category overlap, subType exact match, and tag overlap
    let scored = active.map(p => {
        let score = 0;
        if (p.id === target.id) return { p, score: -1 }; // Skip self

        if (p.category === target.category) score += 5;
        if (p.subType && p.subType === target.subType) score += 8;
        if (p.producerId === target.producerId) score += 3;

        if (p.tags && target.tags) {
            const intersection = p.tags.filter(t => target.tags.includes(t));
            score += intersection.length * 2;
        }

        return { p, score };
    });

    return scored
        .filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(x => x.p);
};
