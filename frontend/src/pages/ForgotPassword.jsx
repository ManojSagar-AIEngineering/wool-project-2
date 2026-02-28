import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, Lock, MessageSquare, ArrowRight, ChevronRight, Loader, ArrowLeft, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './ForgotPassword.module.css';

const ForgotPassword = () => {
    const { forgotPassword, resetPassword } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'newPassword' | 'success'
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [demoOtp, setDemoOtp] = useState('');

    // ─── Step 1: Submit Phone ────────────────────────────────────────────────
    const handlePhone = async (e) => {
        e.preventDefault();
        setError('');
        if (!phone || !/^\+?[0-9]{10,13}$/.test(phone.replace(/\s/g, ''))) {
            setError('Enter a valid phone number (10–13 digits).');
            return;
        }
        setLoading(true);
        await new Promise(r => setTimeout(r, 700));
        const result = forgotPassword(phone.trim());
        setLoading(false);
        if (!result.success) { setError(result.error); return; }
        setDemoOtp(result.otp);
        alert(`🔐 Demo Password Reset OTP sent to ${phone}: ${result.otp}`);
        setStep('otp');
    };

    // ─── Step 2: Verify OTP ──────────────────────────────────────────────────
    const handleOtp = async (e) => {
        e.preventDefault();
        setError('');
        if (!otp || otp.length < 6) { setError('Enter the 6-digit OTP.'); return; }
        // We don't consume the OTP yet (that happens during resetPassword)
        setStep('newPassword');
    };

    // ─── Step 3: Set New Password ────────────────────────────────────────────
    const handleNewPassword = async (e) => {
        e.preventDefault();
        setError('');
        if (newPassword.length < 6) { setError('Password must be at least 6 characters.'); return; }
        if (newPassword !== confirmPassword) { setError('Passwords do not match.'); return; }
        setLoading(true);
        await new Promise(r => setTimeout(r, 700));
        const result = resetPassword(phone.trim(), otp.trim(), newPassword);
        setLoading(false);
        if (!result.success) { setError(result.error); return; }
        setStep('success');
    };

    const steps = ['phone', 'otp', 'newPassword'];
    const currentStepIndex = steps.indexOf(step);

    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1} />
            <div className={styles.bgOrb2} />

            <motion.div className={styles.card} initial={{ opacity: 0, y: 32, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5 }}>
                {/* Progress Bar */}
                {step !== 'success' && (
                    <div className={styles.progress}>
                        {steps.map((s, i) => (
                            <div key={s} className={`${styles.progressDot} ${i <= currentStepIndex ? styles.progressDotActive : ''}`} />
                        ))}
                        <div className={styles.progressLine} style={{ width: `${(currentStepIndex / (steps.length - 1)) * 100}%` }} />
                    </div>
                )}

                <AnimatePresence mode="wait">
                    {/* Step 1: Phone */}
                    {step === 'phone' && (
                        <motion.div key="phone" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                            <div className={styles.cardHeader}>
                                <div className={styles.iconCircle}><Lock size={24} /></div>
                                <h2 className={styles.title}>Forgot Password?</h2>
                                <p className={styles.subtitle}>Enter your registered phone number and we'll send you a reset code.</p>
                            </div>
                            <form onSubmit={handlePhone} className={styles.form}>
                                <div className={styles.field}>
                                    <label className={styles.label}>Registered Phone Number</label>
                                    <div className={styles.inputWrap}>
                                        <Smartphone size={17} className={styles.inputIcon} />
                                        <input
                                            type="tel"
                                            className={styles.input}
                                            placeholder="+91 98765 43210"
                                            value={phone}
                                            onChange={e => setPhone(e.target.value)}
                                            required
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                {error && <p className={styles.error}>{error}</p>}
                                <button type="submit" className={styles.btn} disabled={loading}>
                                    {loading ? <><Loader size={17} className={styles.spin} /> Sending...</> : <>Send Reset Code <ArrowRight size={17} /></>}
                                </button>
                            </form>
                            <Link to="/login" className={styles.backLink}><ArrowLeft size={14} /> Back to Login</Link>
                        </motion.div>
                    )}

                    {/* Step 2: OTP */}
                    {step === 'otp' && (
                        <motion.div key="otp" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                            <div className={styles.cardHeader}>
                                <div className={styles.iconCircle}><MessageSquare size={24} /></div>
                                <h2 className={styles.title}>Enter Reset Code</h2>
                                <p className={styles.subtitle}>A 6-digit code was sent to <strong>{phone}</strong>.</p>
                            </div>
                            <form onSubmit={handleOtp} className={styles.form}>
                                <div className={styles.field}>
                                    <label className={styles.label}>Verification Code</label>
                                    <div className={styles.inputWrap}>
                                        <MessageSquare size={17} className={styles.inputIcon} />
                                        <input
                                            type="text"
                                            className={`${styles.input} ${styles.otpInput}`}
                                            placeholder="6-digit code"
                                            value={otp}
                                            onChange={e => setOtp(e.target.value)}
                                            maxLength={6}
                                            required
                                            autoFocus
                                        />
                                    </div>
                                    {demoOtp && <p className={styles.hint}>Demo OTP: <strong>{demoOtp}</strong></p>}
                                </div>
                                {error && <p className={styles.error}>{error}</p>}
                                <button type="submit" className={styles.btn} disabled={loading}>
                                    <>Verify Code <ChevronRight size={17} /></>
                                </button>
                                <button type="button" className={styles.backLink} onClick={() => setStep('phone')}><ArrowLeft size={14} /> Change number</button>
                            </form>
                        </motion.div>
                    )}

                    {/* Step 3: New Password */}
                    {step === 'newPassword' && (
                        <motion.div key="newPassword" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                            <div className={styles.cardHeader}>
                                <div className={styles.iconCircle}><Lock size={24} /></div>
                                <h2 className={styles.title}>Set New Password</h2>
                                <p className={styles.subtitle}>Choose a strong password for your account.</p>
                            </div>
                            <form onSubmit={handleNewPassword} className={styles.form}>
                                <div className={styles.field}>
                                    <label className={styles.label}>New Password</label>
                                    <div className={styles.inputWrap}>
                                        <Lock size={17} className={styles.inputIcon} />
                                        <input type="password" className={styles.input} placeholder="Min. 6 characters" value={newPassword} onChange={e => setNewPassword(e.target.value)} required autoFocus />
                                    </div>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Confirm Password</label>
                                    <div className={styles.inputWrap}>
                                        <Lock size={17} className={styles.inputIcon} />
                                        <input type="password" className={styles.input} placeholder="Re-enter password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
                                    </div>
                                </div>
                                {error && <p className={styles.error}>{error}</p>}
                                <button type="submit" className={styles.btn} disabled={loading}>
                                    {loading ? <><Loader size={17} className={styles.spin} /> Saving...</> : <>Reset Password <ChevronRight size={17} /></>}
                                </button>
                            </form>
                        </motion.div>
                    )}

                    {/* Success */}
                    {step === 'success' && (
                        <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={styles.successBox}>
                            <div className={styles.successIcon}><CheckCircle size={52} /></div>
                            <h2 className={styles.title}>Password Reset!</h2>
                            <p className={styles.subtitle}>Your password has been updated. You can now sign in with your new password.</p>
                            <button className={styles.btn} onClick={() => navigate('/login')}>Go to Sign In</button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default ForgotPassword;
