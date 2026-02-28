import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { Trash2, ArrowRight, Minus, Plus, ShoppingBag, Tag, X } from 'lucide-react';
import BackButton from '../components/BackButton';
import styles from './Cart.module.css';

export default function Cart() {
    const { cartItems, cartTotals, updateQuantity, removeFromCart, clearCart } = useCart();
    const navigate = useNavigate();

    const [couponCode, setCouponCode] = useState('');
    const [couponError, setCouponError] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState(null);

    const handleApplyCoupon = () => {
        setCouponError('');
        if (!couponCode.trim()) return;

        import('../services/cartService').then(({ validateCoupon }) => {
            const result = validateCoupon(couponCode);
            if (result.success) {
                if (result.coupon.minAmount > cartTotals.subtotal) {
                    setCouponError(`Add ₹${(result.coupon.minAmount - cartTotals.subtotal).toLocaleString()} more to use this coupon.`);
                } else {
                    setAppliedCoupon(result.coupon);
                }
            } else {
                setCouponError(result.error);
            }
        });
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponCode('');
    };

    let discountAmount = 0;
    if (appliedCoupon) {
        if (appliedCoupon.type === 'percent') {
            discountAmount = (cartTotals.subtotal * appliedCoupon.value) / 100;
        } else if (appliedCoupon.type === 'fixed') {
            discountAmount = Math.min(appliedCoupon.value, cartTotals.subtotal);
        }
    }

    const finalTotal = cartTotals.subtotal - discountAmount;

    if (cartItems.length === 0) {
        return (
            <div className={styles.emptyCart}>
                <ShoppingBag size={64} className={styles.emptyIcon} />
                <h2>Your cart is empty</h2>
                <p>Looks like you haven't added any products to your cart yet.</p>
                <Link to="/marketplace" className={styles.returnBtn}>
                    Return to Marketplace
                </Link>
            </div>
        );
    }

    return (
        <div className={styles.cartPage}>
            <div className={styles.cartHeader}>
                <div>
                    <BackButton fallbackPath="/marketplace" label="Back to Shop" />
                    <h1>Shopping Cart</h1>
                </div>
                <span className={styles.itemCount}>{cartTotals.itemCount} Items</span>
            </div>

            <div className={styles.cartContent}>
                <div className={styles.cartItems}>
                    <div className={styles.itemsHeader}>
                        <span className={styles.hProd}>Product</span>
                        <span className={styles.hPrice}>Price</span>
                        <span className={styles.hQty}>Quantity</span>
                        <span className={styles.hTotal}>Total</span>
                    </div>

                    {cartItems.map((item) => (
                        <div key={item.id} className={styles.cartItem}>
                            <div className={styles.itemInfo}>
                                <img src={item.image} alt={item.title} className={styles.itemImg} />
                                <div>
                                    <h3 className={styles.itemTitle}>{item.title}</h3>
                                    {item.variantId && <p className={styles.itemVariant}>Variant: {item.variantId}</p>}
                                </div>
                            </div>

                            <div className={styles.itemPrice}>
                                ₹{item.price.toLocaleString()}
                            </div>

                            <div className={styles.itemQty}>
                                <button onClick={() => updateQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1}>
                                    <Minus size={14} />
                                </button>
                                <span>{item.quantity}</span>
                                <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                                    <Plus size={14} />
                                </button>
                            </div>

                            <div className={styles.itemTotal}>
                                ₹{(item.price * item.quantity).toLocaleString()}
                            </div>

                            <button className={styles.removeBtn} onClick={() => removeFromCart(item.id)} title="Remove item">
                                <Trash2 size={18} />
                            </button>
                        </div>
                    ))}

                    <div className={styles.cartActions}>
                        <button className={styles.clearBtn} onClick={clearCart}>Clear Cart</button>
                        <Link to="/marketplace" className={styles.continueLink}>Continue Shopping</Link>
                    </div>
                </div>

                <div className={styles.cartSidebar}>
                    <div className={styles.summaryCard}>
                        <h2>Order Summary</h2>

                        <div className={styles.summaryRow}>
                            <span>Subtotal</span>
                            <span>₹{cartTotals.subtotal.toLocaleString()}</span>
                        </div>

                        {/* Coupon Logic */}
                        <div className={styles.couponSection}>
                            {appliedCoupon ? (
                                <div className={styles.appliedCoupon}>
                                    <div>
                                        <Tag size={16} />
                                        <span>{appliedCoupon.code} applied</span>
                                    </div>
                                    <button onClick={handleRemoveCoupon}><X size={14} /></button>
                                </div>
                            ) : (
                                <div className={styles.couponInput}>
                                    <input
                                        type="text"
                                        placeholder="Enter coupon code"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                    />
                                    <button onClick={handleApplyCoupon}>Apply</button>
                                </div>
                            )}
                            {couponError && <p className={styles.couponError}>{couponError}</p>}
                        </div>

                        {discountAmount > 0 && (
                            <div className={`${styles.summaryRow} ${styles.discountRow}`}>
                                <span>Discount ({appliedCoupon.code})</span>
                                <span>-₹{discountAmount.toLocaleString()}</span>
                            </div>
                        )}

                        <div className={styles.summaryRow}>
                            <span>Taxes & Shipping</span>
                            <span className={styles.calcMsg}>Calculated at checkout</span>
                        </div>

                        <hr className={styles.summaryDiv} />

                        <div className={`${styles.summaryRow} ${styles.finalTotal}`}>
                            <span>Estimated Total</span>
                            <span>₹{finalTotal.toLocaleString()}</span>
                        </div>

                        <button
                            className={styles.checkoutBtn}
                            onClick={() => navigate('/checkout', { state: { fromCart: true, discountAmount, couponCode: appliedCoupon?.code } })}
                        >
                            Proceed to Checkout <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
