import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
    Phone, Lock, User, Mail, Eye, EyeOff,
    ChevronRight, Loader, ArrowLeft, Chrome, Facebook,
    Tractor, ShoppingBag, ShieldCheck, AlertCircle, Clock
} from 'lucide-react';
import ReCAPTCHA from 'react-google-recaptcha';
import styles from './Login.module.css';

const ROLES_CONFIG = [
    { id: 'customer', icon: <ShoppingBag size={22} />, label: 'Customer', desc: 'Browse & buy' },
    { id: 'producer', icon: <Tractor size={22} />, label: 'Producer', desc: 'Sell & log batches' },
    { id: 'admin', icon: <ShieldCheck size={22} />, label: 'Admin', desc: 'Platform management' },
];

const DEMO_USERS = [
    { role: 'producer', phone: '0000000001', password: 'demo123', label: '🚜 Producer Demo' },
    { role: 'customer', phone: '0000000002', password: 'demo123', label: '🛒 Customer Demo' },
    { role: 'admin', phone: '0000000000', password: 'admin123', label: '⚙️ Admin Demo' },
];

const OTP_TOTAL_SECONDS = 300;  // 5 minutes

const useOTPTimer = (expiresAt) => {
    const [remaining, setRemaining] = useState(() => expiresAt ? Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)) : 0);
    useEffect(() => {
        if (!expiresAt) return;
        const id = setInterval(() => {
            const r = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
            setRemaining(r);
            if (r <= 0) clearInterval(id);
        }, 1000);
        return () => clearInterval(id);
    }, [expiresAt]);
    const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
    const ss = String(remaining % 60).padStart(2, '0');
    return { remaining, label: `${mm}:${ss}` };
};

const Login = () => {
    const { register, signInWithCredentials, verifyAndLogin, login: quickLogin,
        loginWithGoogle, loginWithFacebook, ROLES } = useAuth();
    const navigate = useNavigate();

    const [tab, setTab] = useState('signin');
    const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
    const [role, setRole] = useState('customer');
    const [loading, setLoading] = useState(false);
    const [socialLoading, setSocialLoading] = useState(null); // 'google' | 'facebook'
    const [error, setError] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [otpInfo, setOtpInfo] = useState(null);   // { otp, expiresAt, uid, phone, purpose }
    const [resendCooldown, setResendCooldown] = useState(0);
    const [captchaToken, setCaptchaToken] = useState(null);

    const { remaining: otpRemaining, label: otpTimerLabel } = useOTPTimer(otpInfo?.expiresAt);

    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', otp: '' });
    const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

    // Resend cooldown countdown
    useEffect(() => {
        if (!resendCooldown) return;
        const id = setInterval(() => setResendCooldown(c => c > 0 ? c - 1 : 0), 1000);
        return () => clearInterval(id);
    }, [resendCooldown]);

    const goTo = (dest) => {
        const roleDestMap = { admin: '/admin', producer: '/log-batch', customer: '/marketplace' };
        navigate(roleDestMap[dest] || '/marketplace');
    };

    // ── Social Login ────────────────────────────────────────────────────────
    const handleSocial = async (provider) => {
        setSocialLoading(provider);
        setError('');
        try {
            const fn = provider === 'google' ? loginWithGoogle : loginWithFacebook;
            const result = await fn();
            if (!result.success) { setError(result.error); return; }
            if (result.isNew || !result.user.role) {
                navigate('/setup-role');
            } else {
                goTo(result.user.role);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSocialLoading(null);
        }
    };

    // ── Credentials Submit ───────────────────────────────────────────────────
    const handleCredentials = async (e) => {
        e.preventDefault();
        setError('');

        if (!captchaToken) {
            setError('Please complete the safety verification (reCAPTCHA).');
            return;
        }

        setLoading(true);

        if (tab === 'signup') {
            const result = await register({ name: form.name, email: form.email, phone: form.phone, password: form.password, role });
            setLoading(false);
            if (!result.success) { setError(result.error); return; }
            setOtpInfo({ otp: result.otp, expiresAt: result.expiresAt, uid: result.uid, phone: form.phone, purpose: 'register' });
            setStep('otp');
            alert(`[Demo OTP] Your registration code is: ${result.otp}\n(5 min expiry)`);
        } else {
            const result = await signInWithCredentials({ phone: form.phone, password: form.password });
            setLoading(false);
            if (!result.success) { setError(result.error); return; }
            setOtpInfo({ otp: result.otp, expiresAt: result.expiresAt, uid: result.user.uid, phone: form.phone, purpose: 'login' });
            setStep('otp');
            alert(`[Demo OTP] Your login code is: ${result.otp}\n(5 min expiry — auto-fills demo code)`);
            setForm(p => ({ ...p, otp: result.otp }));
        }
        setResendCooldown(30);
    };

    // ── OTP Verify ───────────────────────────────────────────────────────────
    const handleVerify = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        await new Promise(r => setTimeout(r, 400));
        const result = await verifyAndLogin({ phone: otpInfo.phone, otp: form.otp, purpose: otpInfo.purpose, uid: otpInfo.uid });
        setLoading(false);
        if (!result.success) { setError(result.error); return; }
        goTo(result.user.role);
    };

    // ── Resend OTP ────────────────────────────────────────────────────────────
    const handleResend = async () => {
        if (resendCooldown > 0) return;
        setError('');
        const result = await (tab === 'signup'
            ? register({ name: form.name, email: form.email, phone: form.phone, password: form.password, role })
            : signInWithCredentials({ phone: form.phone, password: form.password }));
        if (!result.success) { setError(result.error); return; }
        setOtpInfo(p => ({ ...p, otp: result.otp, expiresAt: result.expiresAt }));
        if (tab === 'signin') setForm(p => ({ ...p, otp: result.otp }));
        setResendCooldown(30);
        alert(`[Demo] New OTP: ${result.otp}`);
    };

    // ── Demo Quick Login ───────────────────────────────────────────────────────
    const handleDemo = async (demo) => {
        setLoading(true);
        await quickLogin(demo.role);
        setLoading(false);
        goTo(demo.role);
    };

    const tabChange = (t) => {
        setTab(t);
        setStep('credentials');
        setError('');
        setOtpInfo(null);
        setCaptchaToken(null);
        setForm({ name: '', email: '', phone: '', password: '', otp: '' });
    };

    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1} /><div className={styles.bgOrb2} />

            <motion.div className={styles.card} initial={{ opacity: 0, y: 32, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4 }}>
                <div className={styles.cardHeader}>
                    <div className={styles.logoMark}>🌿</div>
                    <h2 className={styles.cardTitle}>WoolBazaar</h2>
                    <p className={styles.cardSub}>{tab === 'signup' ? 'Create your account' : 'Welcome back — sign in'}</p>
                </div>

                {/* Tabs */}
                <div className={styles.tabs}>
                    <div className={styles.tabIndicator} style={{ transform: tab === 'signup' ? 'translateX(100%)' : 'none' }} />
                    <button className={`${styles.tab} ${tab === 'signin' ? styles.tabActive : ''}`} onClick={() => tabChange('signin')}>Sign In</button>
                    <button className={`${styles.tab} ${tab === 'signup' ? styles.tabActive : ''}`} onClick={() => tabChange('signup')}>Sign Up</button>
                </div>

                <AnimatePresence mode="wait">
                    {step === 'credentials' ? (
                        <motion.div key="creds" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                            {/* Social Login Buttons */}
                            <div className={styles.socialRow}>
                                <button className={`${styles.socialBtn} ${styles.googleBtn}`} onClick={() => handleSocial('google')} disabled={!!socialLoading}>
                                    {socialLoading === 'google' ? <Loader size={18} className={styles.spin} /> : <Chrome size={18} />}
                                    Continue with Google
                                </button>
                                <button className={`${styles.socialBtn} ${styles.fbBtn}`} onClick={() => handleSocial('facebook')} disabled={!!socialLoading}>
                                    {socialLoading === 'facebook' ? <Loader size={18} className={styles.spin} /> : <Facebook size={18} />}
                                    Continue with Facebook
                                </button>
                            </div>

                            <div className={styles.divider}><span>or continue with phone</span></div>

                            {/* Role Selector (sign-up only) */}
                            {tab === 'signup' && (
                                <div className={styles.roleSection}>
                                    <p className={styles.roleLabel}>I am a:</p>
                                    <div className={styles.roleGrid}>
                                        {ROLES_CONFIG.map(r => (
                                            <button key={r.id} type="button"
                                                className={`${styles.roleBtn} ${role === r.id ? styles.roleBtnActive : ''}`}
                                                onClick={() => setRole(r.id)}>
                                                <span className={styles.roleIcon}>{r.icon}</span>
                                                <span className={styles.roleName}>{r.label}</span>
                                                <span className={styles.roleDesc}>{r.desc}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <form className={styles.form} onSubmit={handleCredentials}>
                                {tab === 'signup' && (
                                    <>
                                        <div className={styles.field}>
                                            <label className={styles.fieldLabel}>Full Name</label>
                                            <div className={styles.inputWrap}><User size={16} className={styles.inputIcon} />
                                                <input className={styles.input} type="text" placeholder="Priya Sharma" value={form.name} onChange={set('name')} required />
                                            </div>
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.fieldLabel}>Email</label>
                                            <div className={styles.inputWrap}><Mail size={16} className={styles.inputIcon} />
                                                <input className={styles.input} type="email" placeholder="priya@example.com" value={form.email} onChange={set('email')} required />
                                            </div>
                                        </div>
                                    </>
                                )}
                                <div className={styles.field}>
                                    <label className={styles.fieldLabel}>Mobile Number</label>
                                    <div className={styles.inputWrap}><Phone size={16} className={styles.inputIcon} />
                                        <input className={styles.input} type="tel" placeholder="+91 9876543210" value={form.phone} onChange={set('phone')} required />
                                    </div>
                                </div>
                                <div className={styles.field}>
                                    <div className={styles.fieldLabelRow}>
                                        <label className={styles.fieldLabel}>Password</label>
                                        {tab === 'signin' && <Link to="/forgot-password" className={styles.forgotLink}><AlertCircle size={12} /> Forgot password?</Link>}
                                    </div>
                                    <div className={styles.inputWrap}>
                                        <Lock size={16} className={styles.inputIcon} />
                                        <input className={styles.input} type={showPass ? 'text' : 'password'} placeholder="Min. 6 characters" value={form.password} onChange={set('password')} required />
                                        <button type="button" className={styles.eyeBtn} onClick={() => setShowPass(p => !p)} tabIndex={-1}>
                                            {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    </div>
                                </div>

                                {/* reCAPTCHA Widget */}
                                <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 16px', transform: 'scale(0.9)', transformOrigin: 'center' }}>
                                    <ReCAPTCHA
                                        sitekey="6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI" // Google reCAPTCHA test key
                                        onChange={(token) => setCaptchaToken(token)}
                                        theme="dark"
                                    />
                                </div>

                                {error && <div className={styles.errorMsg}><AlertCircle size={14} /> {error}</div>}

                                <button type="submit" className={styles.submitBtn} disabled={loading || !captchaToken}>
                                    {loading ? <><Loader size={17} className={styles.spin} /> Processing...</> : <>{tab === 'signup' ? 'Create Account' : 'Sign In'} <ChevronRight size={17} /></>}
                                </button>
                            </form>

                            {/* Demo Quick Access */}
                            <div className={styles.demoSection}>
                                <p className={styles.demoLabel}>⚡ Quick Demo Access</p>
                                <div className={styles.demoGrid}>
                                    {DEMO_USERS.map(d => (
                                        <button key={d.role} className={styles.demoBtn} onClick={() => handleDemo(d)} disabled={loading}>
                                            {d.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div key="otp" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                            <div className={styles.otpHeader}>
                                <Phone size={32} style={{ color: 'var(--accent)' }} />
                                <h3>Enter Verification Code</h3>
                                <p>We've sent a 6-digit code to <strong>{otpInfo?.phone}</strong></p>
                            </div>

                            {/* OTP Timer */}
                            <div className={styles.otpTimerBox}>
                                <Clock size={14} />
                                <span>Code expires in </span>
                                <strong className={otpRemaining < 60 ? styles.timerUrgent : styles.timerLabel}>{otpTimerLabel}</strong>
                            </div>

                            <form className={styles.form} onSubmit={handleVerify}>
                                <div className={styles.field}>
                                    <input
                                        className={`${styles.input} ${styles.otpInput}`}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        placeholder="000000"
                                        value={form.otp}
                                        onChange={set('otp')}
                                        autoFocus
                                    />
                                </div>

                                {error && <div className={styles.errorMsg}><AlertCircle size={14} /> {error}</div>}

                                <button type="submit" className={styles.submitBtn} disabled={loading || otpRemaining === 0}>
                                    {loading ? <><Loader size={17} className={styles.spin} /> Verifying...</> : <>{tab === 'signup' ? 'Verify & Create Account' : 'Verify & Sign In'} <ChevronRight size={17} /></>}
                                </button>

                                <div className={styles.otpFooter}>
                                    <button type="button" className={styles.backBtn} onClick={() => { setStep('credentials'); setError(''); }}>
                                        <ArrowLeft size={15} /> Back
                                    </button>
                                    <button type="button" className={styles.resendBtn} onClick={handleResend} disabled={resendCooldown > 0}>
                                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default Login;
