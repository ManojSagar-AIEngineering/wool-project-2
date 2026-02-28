import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { createOrder } from '../services/orderService';
import { processPayment, UPI_APPS } from '../services/paymentService';
import { calculateShippingCost, estimateDeliveryDate, assignDeliveryPartner } from '../services/shippingService';
import { evaluateTransactionRisk } from '../services/antiFraudService';
import useRazorpay from 'react-razorpay';
import { ShieldCheck, ArrowRight, Lock, MapPin, CreditCard, CheckCircle2, ChevronRight, AlertTriangle } from 'lucide-react';
import BackButton from '../components/BackButton';
import styles from './Checkout.module.css';

export default function Checkout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { cartItems, cartTotals, clearCart } = useCart();

    // Check if we arrived via "Buy Now" for a single item, or via Cart
    const isBuyNow = location.state?.buyNowItem;
    const checkoutItems = isBuyNow ? [location.state.buyNowItem] : cartItems;

    const baseSubtotal = isBuyNow
        ? location.state.buyNowItem.price * location.state.buyNowItem.quantity
        : cartTotals.subtotal;

    const discountAmount = location.state?.discountAmount || 0;
    const initialTotal = baseSubtotal - discountAmount;

    // Checkout State
    const [step, setStep] = useState(1); // 1: Delivery, 2: Payment, 3: Success
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [orderSuccess, setOrderSuccess] = useState(null);

    const savedAddress = user ? JSON.parse(localStorage.getItem(`wool_address_${user.uid}`) || 'null') : null;
    const [useSavedAddress, setUseSavedAddress] = useState(false);
    const [saveAddress, setSaveAddress] = useState(false);

    const [addressForm, setAddressForm] = useState({
        fullName: savedAddress?.fullName || user?.displayName || user?.name || '',
        email: savedAddress?.email || user?.email || '',
        phone: savedAddress?.phone || '',
        addressLine1: savedAddress?.addressLine1 || user?.location || '',
        city: savedAddress?.city || '',
        state: savedAddress?.state || '',
        pincode: savedAddress?.pincode || '',
    });

    const [shippingOption, setShippingOption] = useState('standard'); // standard, express
    const [calculatedShipping, setCalculatedShipping] = useState({ standard: 0, express: 0 });
    const [finalTotal, setFinalTotal] = useState(0);

    // Payment Form
    const [paymentMethod, setPaymentMethod] = useState('upi'); // upi, card, netbanking, wallet, cod
    const [paymentDetails, setPaymentDetails] = useState({
        upiId: '',
        cardNumber: '',
        cardExpiry: '',
        cardCvv: '',
        bank: '',
        wallet: ''
    });

    useEffect(() => {
        if (!isBuyNow && cartItems.length === 0 && step !== 3) {
            navigate('/marketplace');
        }
    }, [cartItems, isBuyNow, navigate, step]);

    useEffect(() => {
        // Redirect if empty
        if (!checkoutItems || checkoutItems.length === 0) {
            navigate('/marketplace'); // Changed from /cart to /marketplace as per original logic
            return;
        }

        // Calculate dynamic shipping costs
        const stdCost = calculateShippingCost(checkoutItems, 'standard');
        const expCost = calculateShippingCost(checkoutItems, 'express');
        setCalculatedShipping({ standard: stdCost, express: expCost });
    }, [checkoutItems, navigate]);

    useEffect(() => {
        // Calculate dynamic totals
        const currentShippingCost = shippingOption === 'standard' ? calculatedShipping.standard : calculatedShipping.express;
        setFinalTotal(initialTotal + currentShippingCost);
    }, [shippingOption, initialTotal, calculatedShipping]);

    const handleAddressChange = (e) => {
        setAddressForm({ ...addressForm, [e.target.name]: e.target.value });
    };

    const handlePaymentDetailsChange = (e) => {
        setPaymentDetails({ ...paymentDetails, [e.target.name]: e.target.value });
    };

    const proceedToPayment = () => {
        if (!addressForm.fullName || !addressForm.email || !addressForm.addressLine1 || !addressForm.city || !addressForm.pincode) {
            setError('Please fill all required delivery details.');
            return;
        }
        if (saveAddress && user) {
            localStorage.setItem(`wool_address_${user.uid}`, JSON.stringify(addressForm));
        }
        setError('');
        setStep(2);
    };

    const handleOneClickCheckout = async () => {
        if (!savedAddress || !user) return;
        setAddressForm(savedAddress);
        setPaymentMethod('cod'); // Default to COD for 1-click mock
        setSubmitting(true);
        // We will directly place the order with COD
        const fullAddress = `${savedAddress.addressLine1}, ${savedAddress.city}, ${savedAddress.state} - ${savedAddress.pincode}`;

        const partner = assignDeliveryPartner('standard', savedAddress.pincode); // Assuming standard for one-click
        const eta = estimateDeliveryDate('standard');
        const deliveryOpts = {
            deliveryPartner: partner,
            shippingSpeed: 'standard',
            estimatedDeliveryDate: eta
        };

        let allSuccess = true;
        for (const item of checkoutItems) {
            const res = await createOrder(user.uid, savedAddress.fullName, item.productId, item.quantity, fullAddress, deliveryOpts);
            if (!res.success) allSuccess = false;
        }
        if (!allSuccess) {
            setError("Some items could not be ordered. Please check your order history.");
            setSubmitting(false);
            return;
        }
        if (!isBuyNow) clearCart();
        setSubmitting(false);
        setOrderSuccess({ id: `WB_${Math.floor(Math.random() * 1000000)}`, method: 'cod' });
        setStep(3);
    };

    const handlePlaceOrder = async () => {
        setError('');
        setSubmitting(true);

        const fullAddress = `${addressForm.addressLine1}, ${addressForm.city}, ${addressForm.state} - ${addressForm.pincode}`;
        const currentShippingCost = shippingOption === 'standard' ? calculatedShipping.standard : calculatedShipping.express;

        // --- 1. Fraud / Risk Evaluation ---
        const { isFraud, reason } = await evaluateTransactionRisk({
            user,
            cartItems: checkoutItems,
            totalPrice: finalTotal,
            shippingState: addressForm.state
        });

        if (isFraud) {
            setError(`Security Alert: ${reason}. Payment halted.`);
            setSubmitting(false);
            return;
        }

        // --- 2. Payment Gateway Router ---
        if (paymentMethod !== 'cod') {
            // RAZORPAY INTEGRATION (Real gateway opening for Cards/UPI/Netbanking)
            const options = {
                key: 'rzp_test_YourTestKeyHere', // Mock Razorpay key for demo
                amount: finalTotal * 100, // Amount is in currency subunits (paise)
                currency: 'INR',
                name: 'WoolBazaar Marketplace',
                description: 'Order Payment',
                prefill: {
                    name: addressForm.fullName,
                    email: addressForm.email,
                    contact: addressForm.phone || ''
                },
                theme: { color: '#D87D4A' },
                handler: async function (response) {
                    // Payment succeeded in Razorpay Modal
                    await finalizeOrderCreation(response.razorpay_payment_id);
                }
            };

            try {
                const Razorpay = window.Razorpay;
                if (!Razorpay) {
                    // fallback to mock if script fails
                    const payRes = await processPayment(paymentMethod, paymentDetails, finalTotal);
                    if (!payRes.success) { setError(payRes.error); setSubmitting(false); return; }
                    await finalizeOrderCreation(`mock_pay_${Date.now()}`);
                    return;
                }

                const rzp = new Razorpay(options);
                rzp.on('payment.failed', function (response) {
                    setError(`Payment Failed: ${response.error.description}`);
                    setSubmitting(false);
                });
                rzp.open();
            } catch (e) {
                setError('Could not initialize payment secure gateway.');
                setSubmitting(false);
            }
        } else {
            // Cash on Delivery
            await finalizeOrderCreation(`cod_${Date.now()}`);
        }
    };

    const finalizeOrderCreation = async (paymentId) => {
        // Prepare dynamic shipping options block to save with order
        const partner = assignDeliveryPartner(shippingOption, addressForm.pincode);
        const eta = estimateDeliveryDate(shippingOption);
        const deliveryOpts = {
            deliveryPartner: partner,
            shippingSpeed: shippingOption,
            estimatedDeliveryDate: eta
        };

        const fullAddress = `${addressForm.addressLine1}, ${addressForm.city}, ${addressForm.state} - ${addressForm.pincode}`;
        const buyerId = user?.uid || `guest_${Date.now()}`;

        let allSuccess = true;
        for (const item of checkoutItems) {
            const res = await createOrder(buyerId, addressForm.fullName, item.productId, item.quantity, fullAddress, deliveryOpts);
            if (!res.success) {
                allSuccess = false;
                console.error("Order creation failed for", item.title, res.error);
            }
        }

        if (!allSuccess) {
            setError("Some items could not be ordered. Please check your order history.");
            setSubmitting(false);
            return;
        }

        // Clear cart if not buy now
        if (!isBuyNow) {
            clearCart();
        }

        setSubmitting(false);
        setOrderSuccess({ id: paymentId, method: paymentMethod });
        setStep(3);
    };

    if (step === 3 && orderSuccess) {
        return (
            <div className={styles.successContainer}>
                <CheckCircle2 size={80} className={styles.successIcon} />
                <h1>Order Placed Successfully!</h1>
                <p className={styles.orderId}>Order ID: {orderSuccess.id}</p>
                <p className={styles.orderMsg}>
                    Thank you, {addressForm.fullName}. Your order has been confirmed.
                    {orderSuccess.method === 'cod' ? ' Please keep exact change ready at delivery.' : ' Payment received.'}
                </p>
                <div className={styles.successActions}>
                    <button className={styles.btnPrimary} onClick={() => navigate('/user-orders')}>View Orders</button>
                    <button className={styles.btnSecondary} onClick={() => navigate('/marketplace')}>Continue Shopping</button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.checkoutPage}>
            <div className={styles.header}>
                <div>
                    <BackButton fallbackPath="/cart" label="Back to Cart" />
                    <h1>Checkout</h1>
                </div>
                <div className={styles.stepper}>
                    <div className={`${styles.step} ${step >= 1 ? styles.activeStep : ''} `}>1. Delivery</div>
                    <div className={styles.stepLine}></div>
                    <div className={`${styles.step} ${step >= 2 ? styles.activeStep : ''} `}>2. Payment</div>
                </div>
            </div>

            <div className={styles.checkoutLayout}>
                {/* Main Form Area */}
                <div className={styles.mainContent}>
                    {error && (
                        <div className={styles.errorBanner}>
                            <AlertTriangle size={18} /> {error}
                        </div>
                    )}

                    {step === 1 && (
                        <div className={styles.formSection}>
                            <h2 className={styles.sectionTitle}><MapPin size={20} /> Delivery Details</h2>
                            {/* Guest Notice & One-click */}
                            {!user ? (
                                <div className={styles.guestNotice}>
                                    Checking out as Guest. <a href="/login">Login</a> for faster checkout.
                                </div>
                            ) : savedAddress ? (
                                <div className={styles.oneClickBanner}>
                                    <p>You have a saved address. ⚡ Use One-Click Checkout for instant delivery via Cash on Delivery.</p>
                                    <button className={styles.oneClickBtn} onClick={handleOneClickCheckout} disabled={submitting}>
                                        ⚡ One-Click Checkout
                                    </button>
                                </div>
                            ) : null}

                            <div className={styles.grid2}>
                                <div className={styles.inputGroup}>
                                    <label>Full Name *</label>
                                    <input type="text" name="fullName" value={addressForm.fullName} onChange={handleAddressChange} required />
                                </div>
                                <div className={styles.inputGroup}>
                                    <label>Email Address *</label>
                                    <input type="email" name="email" value={addressForm.email} onChange={handleAddressChange} required />
                                </div>
                            </div>

                            <div className={styles.grid2}>
                                <div className={styles.inputGroup}>
                                    <label>Phone Number</label>
                                    <input type="tel" name="phone" value={addressForm.phone} onChange={handleAddressChange} />
                                </div>
                            </div>

                            <div className={styles.inputGroup}>
                                <label>Address Line 1 *</label>
                                <input type="text" name="addressLine1" value={addressForm.addressLine1} onChange={handleAddressChange} required placeholder="House No, Building, Street, Area" />
                            </div>

                            <div className={styles.grid3}>
                                <div className={styles.inputGroup}>
                                    <label>City *</label>
                                    <input type="text" name="city" value={addressForm.city} onChange={handleAddressChange} required />
                                </div>
                                <div className={styles.inputGroup}>
                                    <label>State *</label>
                                    <input type="text" name="state" value={addressForm.state} onChange={handleAddressChange} required />
                                </div>
                                <div className={styles.inputGroup}>
                                    <label>Pincode *</label>
                                    <input type="text" name="pincode" value={addressForm.pincode} onChange={handleAddressChange} required />
                                </div>
                            </div>

                            {user && !savedAddress && (
                                <div className={styles.saveAddressCheck}>
                                    <label>
                                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                                        Save this address for future use
                                    </label>
                                </div>
                            )}

                            <h3 className={styles.subTitle}>Shipping Method</h3>
                            <div className={styles.shippingOptions}>
                                <label className={`${styles.shipOption} ${shippingOption === 'standard' ? styles.selectedOpt : ''} `}>
                                    <input type="radio" name="shipping" checked={shippingOption === 'standard'} onChange={() => setShippingOption('standard')} />
                                    <div>
                                        <h4>Standard Delivery</h4>
                                        <p>ETA: {estimateDeliveryDate('standard')}</p>
                                    </div>
                                    <span className={styles.shipPrice}>₹{calculatedShipping.standard}</span>
                                </label>
                                <label className={`${styles.shipOption} ${shippingOption === 'express' ? styles.selectedOpt : ''} `}>
                                    <input type="radio" name="shipping" checked={shippingOption === 'express'} onChange={() => setShippingOption('express')} />
                                    <div>
                                        <h4>Express Delivery</h4>
                                        <p>ETA: {estimateDeliveryDate('express')}</p>
                                    </div>
                                    <span className={styles.shipPrice}>₹{calculatedShipping.express}</span>
                                </label>
                            </div>

                            <button className={styles.continueBtn} onClick={proceedToPayment}>Continue to Payment</button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className={styles.formSection}>
                            <div className={styles.paymentHeader}>
                                <h2 className={styles.sectionTitle}><CreditCard size={20} /> Payment Option</h2>
                                <button className={styles.backLink} onClick={() => setStep(1)}>Edit Delivery</button>
                            </div>

                            <div className={styles.paymentMethodsGrid}>
                                <button className={`${styles.payMethodBtn} ${paymentMethod === 'upi' ? styles.activeMethod : ''} `} onClick={() => setPaymentMethod('upi')}>
                                    UPI
                                </button>
                                <button className={`${styles.payMethodBtn} ${paymentMethod === 'card' ? styles.activeMethod : ''} `} onClick={() => setPaymentMethod('card')}>
                                    Credit/Debit Card
                                </button>
                                <button className={`${styles.payMethodBtn} ${paymentMethod === 'netbanking' ? styles.activeMethod : ''} `} onClick={() => setPaymentMethod('netbanking')}>
                                    Net Banking
                                </button>
                                <button className={`${styles.payMethodBtn} ${paymentMethod === 'wallet' ? styles.activeMethod : ''} `} onClick={() => setPaymentMethod('wallet')}>
                                    Wallets
                                </button>
                                <button className={`${styles.payMethodBtn} ${paymentMethod === 'cod' ? styles.activeMethod : ''} `} onClick={() => setPaymentMethod('cod')}>
                                    Cash on Delivery
                                </button>
                            </div>

                            <div className={styles.paymentDetailsBox}>
                                {paymentMethod === 'upi' && (
                                    <div className={styles.payUpi}>
                                        <div className={styles.upiApps}>
                                            {UPI_APPS.map(app => (
                                                <div key={app.id} className={styles.upiAppIcon}>
                                                    <img src={app.icon} alt={app.name} />
                                                    <span>{app.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className={styles.inputGroup}>
                                            <label>Or enter UPI ID</label>
                                            <input type="text" name="upiId" value={paymentDetails.upiId} onChange={handlePaymentDetailsChange} placeholder="example@upi" />
                                        </div>
                                    </div>
                                )}

                                {paymentMethod === 'card' && (
                                    <div className={styles.payCard}>
                                        <div className={styles.inputGroup}>
                                            <label>Card Number</label>
                                            <input type="text" name="cardNumber" value={paymentDetails.cardNumber} onChange={handlePaymentDetailsChange} placeholder="XXXX XXXX XXXX XXXX" maxLength="19" />
                                        </div>
                                        <div className={styles.grid2}>
                                            <div className={styles.inputGroup}>
                                                <label>Expiry (MM/YY)</label>
                                                <input type="text" name="cardExpiry" value={paymentDetails.cardExpiry} onChange={handlePaymentDetailsChange} placeholder="MM/YY" maxLength="5" />
                                            </div>
                                            <div className={styles.inputGroup}>
                                                <label>CVV</label>
                                                <input type="password" name="cardCvv" value={paymentDetails.cardCvv} onChange={handlePaymentDetailsChange} placeholder="***" maxLength="4" />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {paymentMethod === 'netbanking' && (
                                    <div className={styles.paySelect}>
                                        <label>Select Bank</label>
                                        <select name="bank" value={paymentDetails.bank} onChange={handlePaymentDetailsChange}>
                                            <option value="">Choose your bank</option>
                                            <option value="sbi">State Bank of India</option>
                                            <option value="hdfc">HDFC Bank</option>
                                            <option value="icici">ICICI Bank</option>
                                            <option value="axis">Axis Bank</option>
                                        </select>
                                    </div>
                                )}

                                {paymentMethod === 'wallet' && (
                                    <div className={styles.paySelect}>
                                        <label>Select Wallet</label>
                                        <select name="wallet" value={paymentDetails.wallet} onChange={handlePaymentDetailsChange}>
                                            <option value="">Choose wallet</option>
                                            <option value="amazon">Amazon Pay</option>
                                            <option value="mobikwik">MobiKwik</option>
                                            <option value="freecharge">Freecharge</option>
                                        </select>
                                    </div>
                                )}

                                {paymentMethod === 'cod' && (
                                    <div className={styles.payCod}>
                                        <p>Pay with cash upon delivery. Ensure you have exact change available.</p>
                                    </div>
                                )}
                            </div>

                            <button className={styles.placeOrderBtn} onClick={handlePlaceOrder} disabled={submitting}>
                                {submitting ? 'Processing...' : `Pay ₹${finalTotal.toLocaleString()} & Place Order`}
                                {!submitting && <Lock size={16} />}
                            </button>
                            <p className={styles.secureText}><ShieldCheck size={14} /> Secure Checkout Powered by WoolBazaar</p>
                        </div>
                    )}
                </div>

                {/* Order Summary Sidebar */}
                <div className={styles.summarySidebar}>
                    <h3>Order Summary</h3>
                    <div className={styles.summaryItems}>
                        {checkoutItems.map(item => (
                            <div key={item.id} className={styles.sItem}>
                                <img src={item.image} alt={item.title} />
                                <div className={styles.sItemInfo}>
                                    <h4>{item.title}</h4>
                                    <span>Qty: {item.quantity}</span>
                                </div>
                                <div className={styles.sItemPrice}>₹{(item.price * item.quantity).toLocaleString()}</div>
                            </div>
                        ))}
                    </div>

                    <div className={styles.summaryTotals}>
                        <div className={styles.sRow}>
                            <span>Subtotal</span>
                            <span>₹{baseSubtotal.toLocaleString()}</span>
                        </div>
                        {discountAmount > 0 && (
                            <div className={`${styles.sRow} ${styles.sDiscount} `}>
                                <span>Discount {location.state?.couponCode ? `(${location.state.couponCode})` : ''}</span>
                                <span>-₹{discountAmount.toLocaleString()}</span>
                            </div>
                        )}
                        <div className={styles.sRow}>
                            <span>Shipping ({shippingOption === 'express' ? 'Express' : 'Standard'})</span>
                            <span>{shippingOption === 'standard' && calculatedShipping.standard === 0 ? 'Free' : `₹${shippingOption === 'express' ? calculatedShipping.express : calculatedShipping.standard}`}</span>
                        </div>
                        <div className={`${styles.sRow} ${styles.sFinal} `}>
                            <span>Total</span>
                            <span>₹{finalTotal.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
