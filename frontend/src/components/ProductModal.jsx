import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Package, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import ProductViewer360 from './ProductViewer360';
import DigitalCertificate from './DigitalCertificate';
import VerifiedBadge from './VerifiedBadge';
import { getTargetReviews, getAggregateRating, addReview } from '../services/reviewService';
import SEO from './SEO';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import styles from './ProductModal.module.css';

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

/**
 * Shared Product Detail Modal
 * Props:
 *   product (object)
 *   user (object) — from useAuth()
 *   onClose (fn)
 *   primaryColor (string) — custom theme color, fallback to #D87D4A
 *   showProducerLink (bool) — if true, show a link to the producer's store
 */
const ProductModal = ({ product, user, onClose, primaryColor = '#D87D4A', showProducerLink = false }) => {
    const navigate = useNavigate();
    const { addToCart } = useCart();

    const [selectedVariant, setSelectedVariant] = useState(null);
    const [qty, setQty] = useState(1);
    const [feedback, setFeedback] = useState(null);
    const [mediaTab, setMediaTab] = useState('images'); // images | 360 | video

    // Reviews State
    const [reviews, setReviews] = useState([]);
    const [aggRating, setAggRating] = useState({ average: product.rating, count: product.reviewCount });
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [myRating, setMyRating] = useState(5);
    const [myReviewText, setMyReviewText] = useState('');
    const [myPhotos, setMyPhotos] = useState([]);

    React.useEffect(() => {
        if (product) {
            refreshReviews();
        }
    }, [product]);

    const refreshReviews = () => {
        const revs = getTargetReviews(product.id, 'product');
        setReviews(revs);
        const agg = getAggregateRating(product.id, 'product');
        setAggRating(agg);
    };

    // Derived states to prevent undefined checking errors
    const activeVariant = product.variants?.find(v => v.id === selectedVariant) || null;
    const currentPrice = activeVariant?.price || product.price;
    const currentStock = activeVariant ? activeVariant.stock : (product.stock || 0);

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 3500); };

    const handleAddToCart = () => {
        if (!user) {
            msg('Please sign in to add items to your cart.', 'error');
            setTimeout(() => {
                onClose();
                navigate('/login');
            }, 1500);
            return;
        }

        const result = addToCart(
            product.id,
            selectedVariant,
            qty,
            product.title,
            currentPrice,
            product.images?.[0] || '',
            product.producerId,
            product.unit
        );

        if (result.success) {
            msg(`✅ Added ${qty} to cart!`);
        } else {
            msg(result.error || 'Failed to add to cart', 'error');
        }
    };

    const handlePhotoUpload = (e) => {
        const files = Array.from(e.target.files);
        const newPhotos = files.map(f => URL.createObjectURL(f));
        setMyPhotos(prev => [...prev, ...newPhotos].slice(0, 3)); // Max 3 photos
    };

    const handleSubmitReview = (e) => {
        e.preventDefault();
        if (!user) { msg('Please sign in to review.', 'error'); return; }

        const res = addReview(user.uid, user.name || user.displayName, user.photoURL, product.id, 'product', myRating, myReviewText, myPhotos);
        if (res.success) {
            msg('Review submitted successfully!');
            setShowReviewForm(false);
            setMyReviewText('');
            setMyPhotos([]);
            refreshReviews();
        } else {
            msg(res.error, 'error');
        }
    };

    const handleBuyNow = () => {
        if (!user) {
            msg('Please sign in to buy items.', 'error');
            setTimeout(() => {
                onClose();
                navigate('/login');
            }, 1500);
            return;
        }

        // Ensure stock
        if (currentStock < qty) {
            msg(`Only ${currentStock} units available.`, 'error');
            return;
        }

        // Redirect to checkout with single item state
        navigate('/checkout', {
            state: {
                buyNowItem: {
                    id: `buynow_${Date.now()}`,
                    productId: product.id,
                    variantId: selectedVariant,
                    quantity: qty,
                    title: product.title,
                    price: currentPrice,
                    image: product.images?.[0] || '',
                    producerId: product.producerId,
                    unit: product.unit
                }
            }
        });
        onClose();
    };

    const has360 = product.images360?.length >= 3;
    const hasVideo = !!product.videoData;

    return (
        <motion.div className={styles.modalBackdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
            <SEO
                title={`${product.title} | WoolBazaar`}
                description={product.description}
                image={product.images?.[0] || 'https://woolbazaar.com/og-image.jpg'}
                url={`https://woolbazaar.com/store/${product.producerId}`}
            />
            <motion.div className={styles.modal} initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                onClick={e => e.stopPropagation()}>
                <button className={styles.modalClose} onClick={onClose}>✕</button>

                {/* Media Tabs */}
                {(has360 || hasVideo) && (
                    <div className={styles.mediaTabs}>
                        <button className={`${styles.mediaTab} ${mediaTab === 'images' ? styles.mediaTabActive : ''}`} onClick={() => setMediaTab('images')}>📸 Photos</button>
                        {has360 && <button className={`${styles.mediaTab} ${mediaTab === '360' ? styles.mediaTabActive : ''}`} style={mediaTab === '360' ? { borderColor: primaryColor, color: primaryColor } : {}} onClick={() => setMediaTab('360')}>🔄 360°</button>}
                        {hasVideo && <button className={`${styles.mediaTab} ${mediaTab === 'video' ? styles.mediaTabActive : ''}`} style={mediaTab === 'video' ? { borderColor: primaryColor, color: primaryColor } : {}} onClick={() => setMediaTab('video')}>🎥 Video</button>}
                    </div>
                )}

                {/* Media Panel */}
                <div className={styles.modalMedia}>
                    {mediaTab === 'images' && (
                        product.images?.[0]
                            ? <LazyLoadImage src={product.images[0]} alt={product.title} effect="blur" className={styles.modalMainImg} wrapperClassName={styles.modalMainImgWrapper} />
                            : <div className={styles.modalImgPlaceholder}><Package size={60} /></div>
                    )}
                    {mediaTab === '360' && has360 && (
                        <ProductViewer360 images={product.images360} alt={product.title} />
                    )}
                    {mediaTab === 'video' && hasVideo && (
                        <video src={product.videoData} controls className={styles.modalVideo} />
                    )}
                </div>

                {/* Extra image thumbnails */}
                {mediaTab === 'images' && product.images?.length > 1 && (
                    <div className={styles.thumbRow}>
                        {product.images.map((img, i) => (
                            <img key={i} src={img} alt="" className={styles.thumb} />
                        ))}
                    </div>
                )}

                <div className={styles.modalBody}>
                    <div className={styles.modalHeader}>
                        <div>
                            <h2 className={styles.modalTitle}>{product.title}</h2>
                            <p className={styles.modalCat}>{product.category}{product.subType ? ` · ${product.subType}` : ''}</p>
                        </div>
                        <div className={styles.modalPrice} style={{ color: primaryColor }}>
                            ₹{currentPrice.toLocaleString()}<span>/{product.unit}</span>
                        </div>
                    </div>

                    <div className={styles.ratingBar}>
                        <StarDisplay value={aggRating.average || product.rating} count={aggRating.count || product.reviewCount} />
                    </div>

                    <p className={styles.modalDesc}>{product.description}</p>

                    {/* Producer Link */}
                    {showProducerLink && (
                        <div className={styles.producerLink}>
                            Sold by <a href={`/store/${product.producerId}`} style={{ color: primaryColor }} onClick={e => e.stopPropagation()}>View Store →</a>
                        </div>
                    )}

                    {/* Tags */}
                    {product.tags?.length > 0 && (
                        <div className={styles.tagRow}>
                            {product.tags.map(t => <span key={t} className={styles.tag}>{t}</span>)}
                        </div>
                    )}

                    {/* Variant Selector */}
                    {product.variants?.length > 0 && (
                        <div className={styles.variantSection}>
                            {/* Group: color swatches */}
                            {product.variants.some(v => v.color) && (
                                <div className={styles.variantGroup}>
                                    <div className={styles.variantGroupLabel}>Color</div>
                                    <div className={styles.colorSwatches}>
                                        {product.variants.map(v => v.color && (
                                            <div key={v.id}
                                                title={`${v.color.label} — ${v.stock} left`}
                                                className={`${styles.variantSwatch} ${selectedVariant === v.id ? styles.swatchSelected : ''}`}
                                                style={{ background: v.color.hex, borderColor: selectedVariant === v.id ? primaryColor : 'transparent' }}
                                                onClick={() => setSelectedVariant(selectedVariant === v.id ? null : v.id)}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Option Chips */}
                            <div className={styles.variantGroup}>
                                <div className={styles.variantGroupLabel}>Options</div>
                                <div className={styles.variantChips}>
                                    {product.variants.map(v => (
                                        <button key={v.id}
                                            className={`${styles.variantChip} ${selectedVariant === v.id ? styles.chipSelected : ''} ${v.stock === 0 ? styles.chipOut : ''}`}
                                            style={selectedVariant === v.id ? { borderColor: primaryColor, color: primaryColor } : {}}
                                            onClick={() => setSelectedVariant(selectedVariant === v.id ? null : v.id)}
                                            disabled={v.stock === 0}
                                        >
                                            {v.name || `${v.color?.label || ''} ${v.weight || ''}`}
                                            {v.price && <span className={styles.chipPrice}> · ₹{v.price}</span>}
                                            {v.stock === 0 && <span className={styles.chipOutLabel}> (Out)</span>}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Selected variant details */}
                            {activeVariant && (
                                <div className={styles.variantDetail}>
                                    <span className={styles.variantSku}>SKU: {activeVariant.sku}</span>
                                    <span className={styles.variantStockLabel} style={{ color: activeVariant.stock > (product.lowStockThreshold || 10) ? '#4CAF50' : '#F59E0B' }}>
                                        {activeVariant.stock} {product.unit} available
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Stock */}
                    <div className={styles.stockLine}>
                        <span style={{ color: currentStock > 0 ? '#4CAF50' : '#ef4444' }}>
                            {currentStock > 0 ? `✅ ${currentStock} ${product.unit} in stock` : '❌ Out of stock'}
                        </span>
                    </div>

                    {feedback && <div className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>{feedback.text}</div>}

                    {/* Order Row */}
                    {currentStock > 0 && (
                        <div className={styles.orderRow}>
                            <div className={styles.qtyControl}>
                                <button onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                                <span>{qty}</span>
                                <button onClick={() => setQty(q => Math.min(currentStock, q + 1))}>+</button>
                            </div>
                            <div className={styles.orderSubtotal}>₹{(currentPrice * qty).toLocaleString()}</div>

                            <div className={styles.actionButtons}>
                                <button className={styles.cartBtn} onClick={handleAddToCart}>
                                    <ShoppingCart size={16} /> Add to Cart
                                </button>
                                <button className={styles.buyBtn} style={{ background: primaryColor }} onClick={handleBuyNow}>
                                    <CreditCard size={16} /> Buy Now
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Certificate */}
                    {product.certificate?.enabled && (
                        <div className={styles.certWrap}>
                            <DigitalCertificate certificate={product.certificate} productTitle={product.title} />
                        </div>
                    )}

                    {/* --- Reviews Section --- */}
                    <div className={styles.reviewsSection}>
                        <div className={styles.reviewsHeader}>
                            <h3>Customer Reviews</h3>
                            {user && !showReviewForm && (
                                <button className={styles.writeReviewBtn} onClick={() => setShowReviewForm(true)}>
                                    Write a Review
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
                                        placeholder="What did you like or dislike? (minimum 10 chars)"
                                        value={myReviewText}
                                        onChange={e => setMyReviewText(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className={styles.formGroup}>
                                    <label>Photos (Optional, max 3)</label>
                                    <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} />
                                    {myPhotos.length > 0 && (
                                        <div className={styles.photoPreviewRow}>
                                            {myPhotos.map((p, i) => <img key={i} src={p} alt="upload preview" className={styles.photoPreview} />)}
                                        </div>
                                    )}
                                </div>
                                <div className={styles.formActions}>
                                    <button type="submit" className={styles.submitReviewBtn}>Submit Review</button>
                                    <button type="button" className={styles.cancelReviewBtn} onClick={() => setShowReviewForm(false)}>Cancel</button>
                                </div>
                            </form>
                        )}

                        <div className={styles.reviewList}>
                            {reviews.length === 0 ? (
                                <p className={styles.noReviews}>No reviews yet. Be the first to review this product!</p>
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
                                        {r.photos?.length > 0 && (
                                            <div className={styles.rPhotos}>
                                                {r.photos.map((p, i) => <img key={i} src={p} alt="Review photo" />)}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    {/* --- End Reviews Section --- */}

                </div>
            </motion.div>
        </motion.div>
    );
};

export default ProductModal;
