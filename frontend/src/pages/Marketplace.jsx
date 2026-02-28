import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MapPin, Search, Filter, X, SlidersHorizontal, TrendingUp, Sparkles, Clock, History, ChevronRight } from 'lucide-react';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { searchProducts, getSearchSuggestions, getTrendingProducts, getRecentlyViewed, getRecommendedForYou, recordProductView } from '../services/searchService';
import { getAggregateRating } from '../services/reviewService';
import { initializeMarketplace } from '../services/productService';
import ProductModal from '../components/ProductModal';
import SEO from '../components/SEO';
import styles from './Marketplace.module.css';
import woolData from '../data/woolClassification.json';

const WOOL_CATEGORIES = ['All', ...woolData.categories.map(c => c.name)];

const StarDisplay = ({ value, count }) => (
    <span className={styles.stars}>
        {'★'.repeat(Math.round(value || 0))}{'☆'.repeat(5 - Math.round(value || 0))}
        {count > 0 && <small>({count})</small>}
    </span>
);

export default function Marketplace() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Search and Filter State
    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchRef = useRef(null);

    const [filters, setFilters] = useState({ category: 'All', minPrice: '', maxPrice: '', location: '', minRating: 0 });
    const [showFilters, setShowFilters] = useState(false);

    // Results State
    const [searchResults, setSearchResults] = useState(null); // null means "show discovery rails", array means "show search results"

    // Discovery Rails State
    const [trending, setTrending] = useState([]);
    const [recent, setRecent] = useState([]);
    const [recommended, setRecommended] = useState([]);

    // Modal
    const [selectedProduct, setSelectedProduct] = useState(null);

    // Load initial discovery data
    useEffect(() => {
        initializeMarketplace();
        setTrending(getTrendingProducts(8));
        if (user) {
            setRecent(getRecentlyViewed(user.uid, 6));
            setRecommended(getRecommendedForYou(user.uid, 6));
        } else {
            setRecommended(getRecommendedForYou(null, 6));
        }
    }, [user]);

    // Handle clicks outside search for suggestions dropdown
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Search Execution
    const executeSearch = (searchQuery = query, forceFilters = filters) => {
        setShowSuggestions(false);

        // If query and filters are empty, return to discovery view
        if (!searchQuery && forceFilters.category === 'All' && !forceFilters.minPrice && !forceFilters.maxPrice && !forceFilters.location && forceFilters.minRating === 0) {
            setSearchResults(null);
            return;
        }

        const results = searchProducts(searchQuery, forceFilters);
        setSearchResults(results);
    };

    // Auto-suggestions
    const handleQueryChange = (e) => {
        const val = e.target.value;
        setQuery(val);
        if (val.length >= 2) {
            setSuggestions(getSearchSuggestions(val));
            setShowSuggestions(true);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
        }
    };

    const applySuggestion = (sug) => {
        setQuery(sug.text);
        executeSearch(sug.text, filters);
    };

    // Open Product Modal and record view history
    const openProduct = (product) => {
        setSelectedProduct(product);
        if (user) {
            recordProductView(user.uid, product.id);
            // Update Recent rail in background
            setRecent(getRecentlyViewed(user.uid, 6));
        }
    };

    const clearFilters = () => {
        const reset = { category: 'All', minPrice: '', maxPrice: '', location: '', minRating: 0 };
        setFilters(reset);
        executeSearch(query, reset);
    };

    const isSearching = searchResults !== null;

    // A helper to render a product card for grids/rails
    const ProductCard = ({ p, index }) => {
        // Fetch live aggregate rating for this product from the reviewService
        const liveRating = getAggregateRating(p.id, 'product');

        return (
            <motion.div
                className={styles.pCard}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }}
                whileHover={{ y: -4 }}
                onClick={() => openProduct(p)}
            >
                <div className={styles.pImgWrap}>
                    {p.images?.[0] ? (
                        <LazyLoadImage
                            src={p.images[0]}
                            alt={p.title}
                            effect="blur"
                            className={styles.pImg}
                            wrapperClassName={styles.pImgWrapper}
                        />
                    ) : <div className={styles.pPlaceholder}><Search size={32} /></div>}
                    <div className={styles.pBadges}>
                        {p.images360?.length > 0 && <span className={styles.badgeSm} style={{ background: '#D87D4A' }}>360°</span>}
                        {p.certificate?.enabled && <span className={styles.badgeSm} style={{ background: '#C9A84C' }}>Cert</span>}
                    </div>
                </div>
                <div className={styles.pBody}>
                    <h3 className={styles.pTitle}>{p.title}</h3>
                    <p className={styles.pCat}>{p.category}</p>
                    <div className={styles.pMeta}>
                        <span className={styles.pPrice}>₹{p.price.toLocaleString()}</span>
                        {/* Use live rating, fallback to static p.rating if no reviews yet */}
                        <StarDisplay value={liveRating.average || p.rating} count={liveRating.count || 0} />
                    </div>
                </div>
            </motion.div>
        );
    };

    return (
        <div className={styles.page}>
            <SEO
                title="Marketplace | WoolBazaar"
                description="Browse thousands of premium wool listings. Filter by micron count, breed, and location."
            />
            <div className={styles.inner}>

                {/* Header & Search */}
                <div className={styles.headerArea}>
                    <h1 className={styles.pageTitle}>Marketplace Discover</h1>

                    <div className={styles.searchContainer} ref={searchRef}>
                        <div className={styles.searchBox}>
                            <Search className={styles.searchIcon} size={20} />
                            <input
                                className={styles.searchInput}
                                placeholder="Search products, categories, or keywords..."
                                value={query}
                                onChange={handleQueryChange}
                                onKeyDown={(e) => e.key === 'Enter' && executeSearch()}
                                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                            />
                            {query && <button className={styles.clearBtn} onClick={() => { setQuery(''); setSuggestions([]); executeSearch('', filters); }}><X size={16} /></button>}
                            <button className={styles.filterToggle} onClick={() => setShowFilters(!showFilters)}>
                                <SlidersHorizontal size={18} /> Filters
                            </button>
                            <button className={styles.searchBtn} onClick={() => executeSearch()}>Search</button>
                        </div>

                        {/* Suggestions Dropdown */}
                        <AnimatePresence>
                            {showSuggestions && suggestions.length > 0 && (
                                <motion.div className={styles.suggestions} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                                    {suggestions.map((sug, i) => (
                                        <div key={i} className={styles.sugItem} onClick={() => applySuggestion(sug)}>
                                            {sug.type === 'tag' ? <span className={styles.sugTagBadge}>Tag</span> : <Search size={14} className={styles.sugIcon} />}
                                            <span className={styles.sugText}>{sug.text}</span>
                                        </div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Expandable Filters */}
                    <AnimatePresence>
                        {showFilters && (
                            <motion.div className={styles.filterPanel} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                                <div className={styles.filterGrid}>
                                    <div className={styles.fGroup}>
                                        <label>Category</label>
                                        <select value={filters.category} onChange={e => { setFilters({ ...filters, category: e.target.value }); executeSearch(query, { ...filters, category: e.target.value }); }}>
                                            {WOOL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.fGroup}>
                                        <label>Price Range (₹)</label>
                                        <div className={styles.fRow}>
                                            <input type="number" placeholder="Min" value={filters.minPrice} onChange={e => setFilters({ ...filters, minPrice: e.target.value })} onBlur={() => executeSearch()} />
                                            <span>-</span>
                                            <input type="number" placeholder="Max" value={filters.maxPrice} onChange={e => setFilters({ ...filters, maxPrice: e.target.value })} onBlur={() => executeSearch()} />
                                        </div>
                                    </div>
                                    <div className={styles.fGroup}>
                                        <label>Producer / Location</label>
                                        <input type="text" placeholder="e.g. Karnataka" value={filters.location} onChange={e => setFilters({ ...filters, location: e.target.value })} onBlur={() => executeSearch()} />
                                    </div>
                                    <div className={styles.fGroup}>
                                        <label>Minimum Rating</label>
                                        <select value={filters.minRating} onChange={e => { setFilters({ ...filters, minRating: Number(e.target.value) }); executeSearch(query, { ...filters, minRating: Number(e.target.value) }); }}>
                                            <option value={0}>Any</option>
                                            <option value={4}>4+ Stars</option>
                                            <option value={4.5}>4.5+ Stars</option>
                                        </select>
                                    </div>
                                </div>
                                <div className={styles.filterActions}>
                                    <button className={styles.fClearBtn} onClick={clearFilters}>Reset Filters</button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Main Content Area */}
                {isSearching ? (
                    /* Search Results View */
                    <div className={styles.resultsArea}>
                        <div className={styles.resultsHeader}>
                            <h2>{searchResults.length} Results {query ? `for "${query}"` : ''}</h2>
                        </div>
                        {searchResults.length === 0 ? (
                            <div className={styles.emptyState}>
                                <Search size={48} />
                                <h3>No products found</h3>
                                <p>Try adjusting your search or filters.</p>
                                <button className={styles.fClearBtn} onClick={clearFilters}>Clear Filters</button>
                            </div>
                        ) : (
                            <div className={styles.resultsGrid}>
                                {searchResults.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
                            </div>
                        )}
                    </div>
                ) : (
                    /* Discovery View (Rails) */
                    <div className={styles.discoveryArea}>

                        {/* AI Recommendations */}
                        {recommended.length > 0 && (
                            <div className={styles.rail}>
                                <div className={styles.railHeader}>
                                    <h2 className={styles.railTitle}><Sparkles size={20} className={styles.iconAi} /> Recommended For You</h2>
                                    <span className={styles.railSub}>Based on your recent activity</span>
                                </div>
                                <div className={styles.railScroll}>
                                    {recommended.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
                                </div>
                            </div>
                        )}

                        {/* Trending */}
                        {trending.length > 0 && (
                            <div className={styles.rail}>
                                <div className={styles.railHeader}>
                                    <h2 className={styles.railTitle}><TrendingUp size={20} className={styles.iconHot} /> Trending Now</h2>
                                    <button className={styles.viewAllBtn} onClick={() => { setFilters({ ...filters, minRating: 4 }); executeSearch('', { ...filters, minRating: 4 }); }}>View All <ChevronRight size={14} /></button>
                                </div>
                                <div className={styles.railScroll}>
                                    {trending.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
                                </div>
                            </div>
                        )}

                        {/* Recently Viewed */}
                        {recent.length > 0 && (
                            <div className={styles.rail}>
                                <div className={styles.railHeader}>
                                    <h2 className={styles.railTitle}><History size={20} className={styles.iconRecent} /> Recently Viewed</h2>
                                </div>
                                <div className={styles.railScroll}>
                                    {recent.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
                                </div>
                            </div>
                        )}

                    </div>
                )}
            </div>

            {/* Shared Product Modal */}
            <AnimatePresence>
                {selectedProduct && (
                    <ProductModal
                        product={selectedProduct}
                        user={user}
                        onClose={() => setSelectedProduct(null)}
                        showProducerLink={true}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
