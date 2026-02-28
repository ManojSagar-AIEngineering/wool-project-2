import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Package, Instagram, Phone, Globe, ShoppingCart, ShieldCheck, Award, Play, Pause } from 'lucide-react';
import { getAllActiveProducts } from '../services/productService';
import { getOrCreateStore, getProducerRating } from '../services/storeService';
import { useAuth } from '../context/AuthContext';
import { createOrder } from '../services/orderService';
import { getTargetReviews, getAggregateRating, addReview } from '../services/reviewService';
import ProductModal from '../components/ProductModal';
import VerifiedBadge from '../components/VerifiedBadge';
import HeritageBadge from '../components/HeritageBadge';
import BackButton from '../components/BackButton';
import styles from './ProducerStore.module.css';

const StarDisplay = ({ value, count, interactive, onSelect }) => (
    <span className={styles.stars}>
        {[1, 2, 3, 4, 5].map(star => (
            <span
                key={star}
                onClick={() => interactive && onSelect && onSelect(star)}
                style={{ cursor: interactive ? 'pointer' : 'default', color: star <= Math.round(value || 0) ? '#F59E0B' : 'var(--border)' }}
            >
                {star <= Math.round(value || 0) ? '★' : '☆'}
            </span>
        ))}
        {count !== undefined && count > 0 && <small>({count})</small>}
    </span>
);


// ── Main Store Page ────────────────────────────────────────────────────────────
const ProducerStore = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const [store, setStore] = useState(null);
    const [products, setProducts] = useState([]);
    const [selected, setSelected] = useState(null); // product for modal
    const [feedback, setFeedback] = useState(null);

    // Reviews State
    const [reviews, setReviews] = useState([]);
    const [aggRating, setAggRating] = useState({ average: 0, count: 0 });
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [myRating, setMyRating] = useState(5);
    const [myReviewText, setMyReviewText] = useState('');

    useEffect(() => {
        if (!id) return;
        const s = getOrCreateStore(id, 'Producer');
        setStore(s);
        setProducts(getAllActiveProducts().filter(p => p.producerId === id));
        refreshReviews();
    }, [id]);

    const refreshReviews = () => {
        if (!id) return;
        setReviews(getTargetReviews(id, 'producer'));
        setAggRating(getAggregateRating(id, 'producer'));
    };

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 4000); };

    const handleSubmitReview = (e) => {
        e.preventDefault();
        if (!user) { msg('Please sign in to review.', 'error'); return; }

        const res = addReview(user.uid, user.name || user.displayName, user.photoURL, id, 'producer', myRating, myReviewText, []);
        if (res.success) {
            msg('Store review submitted!');
            setShowReviewForm(false);
            setMyReviewText('');
            refreshReviews();
        } else {
            msg(res.error, 'error');
        }
    };

    if (!store) return <div style={{ padding: '100px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading store…</div>;
    const primaryColor = store.primaryColor || '#D87D4A';

    return (
        <div className={styles.page}>
            {/* Banner */}
            <div className={styles.banner} style={{
                background: store.bannerData ? `url(${store.bannerData}) center/cover` : `linear-gradient(135deg, ${primaryColor}30, ${primaryColor}08)`,
                borderBottom: `1px solid ${primaryColor}22`,
            }}>
                <div className={styles.bannerOverlay}>
                    <div className={styles.storeHeader}>
                        <div className={styles.logoWrap} style={{ borderColor: primaryColor }}>
                            {store.logoData ? <img src={store.logoData} alt={store.storeName} className={styles.logo} /> : <span className={styles.logoEmoji}>🌿</span>}
                        </div>
                        <div className={styles.storeInfo}>
                            <div style={{ marginBottom: '8px' }}>
                                <BackButton fallbackPath="/marketplace" label="Back to Market" />
                            </div>
                            <h1 className={styles.storeName}>
                                {store.storeName}
                                {store.isHeritageCertified && <HeritageBadge size="md" className={styles.heritageBadgeTop} title="Heritage Certified Producer" />}
                            </h1>
                            <p className={styles.tagline}>{store.tagline}</p>
                            <div className={styles.metaRow}>
                                <StarDisplay value={aggRating.average} count={aggRating.count} />
                                <span className={styles.productCount}>{products.length} products</span>
                                {aggRating.average >= 4.5 && <span className={styles.topRated}><ShieldCheck size={13} style={{ color: primaryColor }} /> Top Rated</span>}
                            </div>
                        </div>
                    </div>
                    <div className={styles.socialLinks}>
                        {store.socialLinks?.instagram && <a href={`https://instagram.com/${store.socialLinks.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" className={styles.socialLink} style={{ color: primaryColor }}><Instagram size={17} /></a>}
                        {store.socialLinks?.whatsapp && <a href={`https://wa.me/${store.socialLinks.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className={styles.socialLink} style={{ color: primaryColor }}><Phone size={17} /></a>}
                        {store.socialLinks?.website && <a href={store.socialLinks.website} target="_blank" rel="noreferrer" className={styles.socialLink} style={{ color: primaryColor }}><Globe size={17} /></a>}
                    </div>
                </div>
            </div>

            <div className={styles.inner}>
                {feedback && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>{feedback.text}</motion.div>}

                {/* About */}
                {store.aboutText && (
                    <div className={styles.aboutSection}>
                        <h2 className={styles.sectionTitle} style={{ color: primaryColor }}>About This Store</h2>
                        <p className={styles.aboutText}>{store.aboutText}</p>
                    </div>
                )}

                {/* Meet the Producer Link */}
                <div className={styles.meetProducerSection}>
                    <Link to="/stories" className={styles.meetProducerBtn} style={{ borderColor: primaryColor, color: primaryColor }}>
                        📖 Meet the Producer & Read Their Story →
                    </Link>
                </div>

                {/* Products */}
                <h2 className={styles.sectionTitle} style={{ color: primaryColor }}><Package size={18} /> Products</h2>
                {products.length === 0
                    ? <div className={styles.emptyState}><Package size={48} /><p>No products listed yet.</p></div>
                    : (
                        <div className={styles.productGrid}>
                            {products.map(p => (
                                <motion.div key={p.id} className={styles.productCard} whileHover={{ y: -3 }} onClick={() => setSelected(p)}>
                                    <div className={styles.productImgWrap}>
                                        {p.images?.[0]
                                            ? <img src={p.images[0]} alt={p.title} className={styles.productImg} />
                                            : <div className={styles.productImgPlaceholder}><Package size={32} /></div>
                                        }
                                        {p.stock === 0 && !p.variants?.some(v => v.stock > 0) && <div className={styles.outBadge}>Out of Stock</div>}
                                        {/* Feature badges */}
                                        <div className={styles.featureBadges}>
                                            {p.images360?.length >= 3 && <span className={styles.badgeSmall} style={{ background: 'rgba(216,125,74,0.8)' }}>360°</span>}
                                            {p.videoData && <span className={styles.badgeSmall} style={{ background: 'rgba(92,143,219,0.8)' }}>🎥</span>}
                                            {p.certificate?.enabled && <span className={styles.badgeSmall} style={{ background: 'rgba(201,168,76,0.8)' }}><Award size={10} /></span>}
                                        </div>
                                    </div>
                                    <div className={styles.productBody}>
                                        <h3 className={styles.productTitle}>{p.title}</h3>
                                        <p className={styles.productCat}>{p.category}</p>
                                        <p className={styles.productDesc}>{p.description?.slice(0, 70)}{p.description?.length > 70 ? '…' : ''}</p>
                                        {p.variants?.length > 0 && (
                                            <div className={styles.variantSwatchRow}>
                                                {p.variants.filter(v => v.color).slice(0, 5).map(v => (
                                                    <span key={v.id} className={styles.miniSwatch} style={{ background: v.color.hex }} title={v.color.label} />
                                                ))}
                                                {p.variants.length > 5 && <span className={styles.moreVariants}>+{p.variants.length - 5}</span>}
                                            </div>
                                        )}
                                        <div className={styles.productMeta}>
                                            <span className={styles.productPrice} style={{ color: primaryColor }}>₹{p.price.toLocaleString()}/{p.unit}</span>
                                            <span className={styles.productStock}>{p.stock > 0 ? `${p.stock} left` : 'Sold out'}</span>
                                        </div>
                                        <StarDisplay value={p.rating} count={p.reviewCount} />
                                        <button className={styles.viewBtn} style={{ borderColor: primaryColor, color: primaryColor }}>View Details →</button>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )
                }

                {/* Reviews Section */}
                <div className={styles.reviewSection}>
                    <div className={styles.reviewsHeader}>
                        <h2 className={styles.sectionTitle} style={{ color: primaryColor }}>⭐ Store Reviews</h2>
                        {user && !showReviewForm && (
                            <button className={styles.writeReviewBtn} style={{ borderColor: primaryColor, color: primaryColor }} onClick={() => setShowReviewForm(true)}>
                                Rate this Store
                            </button>
                        )}
                    </div>

                    {showReviewForm && (
                        <form className={styles.reviewForm} onSubmit={handleSubmitReview}>
                            <h4>Write your review</h4>
                            <div className={styles.formGroup}>
                                <label>Rating</label>
                                <StarDisplay value={myRating} interactive onSelect={setMyRating} />
                            </div>
                            <div className={styles.formGroup}>
                                <label>Review</label>
                                <textarea
                                    rows={3}
                                    placeholder="How was your experience with this producer? (minimum 10 chars)"
                                    value={myReviewText}
                                    onChange={e => setMyReviewText(e.target.value)}
                                    required
                                />
                            </div>
                            <div className={styles.formActions}>
                                <button type="submit" className={styles.submitReviewBtn} style={{ background: primaryColor }}>Submit Review</button>
                                <button type="button" className={styles.cancelReviewBtn} onClick={() => setShowReviewForm(false)}>Cancel</button>
                            </div>
                        </form>
                    )}

                    <div className={styles.reviewList}>
                        {reviews.length === 0 ? (
                            <p className={styles.emptyState}>No reviews yet.</p>
                        ) : (
                            reviews.map(r => (
                                <div key={r.id} className={styles.reviewCard}>
                                    <div className={styles.reviewTop}>
                                        <div className={styles.rUser}>
                                            <img src={r.userAvatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.userName)}&background=random`} alt="Avatar" className={styles.rAvatar} />
                                            <div className={styles.rMeta}>
                                                <strong>{r.userName}</strong>
                                                <span className={styles.rDate}>{new Date(r.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            {r.isVerified && <VerifiedBadge size="sm" wrapperStyle={{ marginLeft: '8px' }} tooltip="Verified Buyer" />}
                                        </div>
                                        <StarDisplay value={r.rating} />
                                    </div>
                                    <p className={styles.rText}>{r.text}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Product Detail Modal */}
            <AnimatePresence>
                {selected && (
                    <ProductModal
                        product={selected}
                        primaryColor={primaryColor}
                        onClose={() => setSelected(null)}
                        user={user}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default ProducerStore;
