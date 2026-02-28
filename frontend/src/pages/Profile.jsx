import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import VerifiedBadge from '../components/VerifiedBadge';
import useUserLocation from '../hooks/useLocation';
import {
    User, Mail, Phone, MapPin, FileText, Lock, Edit3, Save, X,
    LogOut, Shield, CheckCircle, Clock, AlertTriangle, Globe, MapPinIcon, Loader, Smartphone
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import BackButton from '../components/BackButton';
import styles from './Profile.module.css';

const LANGS = [
    { code: 'en', label: 'English' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'mr', label: 'मराठी' },
    { code: 'te', label: 'తెలుగు' },
];

const KYC_STATUS_INFO = {
    none: { color: '#888', icon: Shield, label: 'Not Started', desc: 'Complete KYC to get a verification badge.' },
    pending: { color: '#F59E0B', icon: Clock, label: 'Pending Review', desc: 'Your KYC is under review. This usually takes 1–2 business days.' },
    approved: { color: '#4CAF50', icon: CheckCircle, label: 'Approved', desc: 'You are a verified producer! Your profile shows a verified badge.' },
    rejected: { color: '#ef4444', icon: AlertTriangle, label: 'Rejected', desc: 'Your KYC was rejected. Click below to resubmit with correct documents.' },
};

const Profile = () => {
    const { user, logout, updateProfile, changePassword, updateDisplayNameLang, setLanguagePreference, isAdmin, isProducer } = useAuth();
    const { detectLocation, loading: locLoading, city, state: locState, error: locError } = useUserLocation();
    const navigate = useNavigate();

    const [editing, setEditing] = useState(false);
    const [editData, setEditData] = useState({});
    const [editNames, setEditNames] = useState({}); // { en, kn, mr, te }
    const [editingPass, setEditingPass] = useState(false);
    const [passData, setPassData] = useState({ old: '', newPw: '', confirm: '' });
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'names' | 'security' | 'kyc'

    // 2FA Setup State
    const [setup2FA, setSetup2FA] = useState(false);
    const [totpSecret] = useState(Math.random().toString(36).substring(2, 10).toUpperCase()); // Mock secret

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        setEditData({ name: user.name || '', email: user.email || '', location: user.location || '', bio: user.bio || '' });
        setEditNames({ en: user.displayNames?.en || user.name || '', kn: user.displayNames?.kn || '', mr: user.displayNames?.mr || '', te: user.displayNames?.te || '' });
    }, [user]);

    if (!user) return null;

    const kycInfo = KYC_STATUS_INFO[user.kycStatus || 'none'];
    const kycColor = kycInfo.color;
    const KycIcon = kycInfo.icon;

    const showMessage = (msg, type = 'success') => {
        setFeedback({ msg, type });
        setTimeout(() => setFeedback(null), 3500);
    };

    const handleSave = async () => {
        setSaving(true);
        await new Promise(r => setTimeout(r, 400));
        const result = updateProfile(editData);
        setSaving(false);
        if (result.success) { setEditing(false); showMessage('Profile updated!'); }
        else showMessage(result.error, 'error');
    };

    const handleSaveNames = async () => {
        setSaving(true);
        await new Promise(r => setTimeout(r, 300));
        for (const [lang, val] of Object.entries(editNames)) {
            if (val !== (user.displayNames?.[lang] || '')) {
                updateDisplayNameLang(lang, val);
            }
        }
        setSaving(false);
        showMessage('Display names saved!');
    };

    const handleChangePass = async () => {
        if (passData.newPw !== passData.confirm) { showMessage('Passwords do not match.', 'error'); return; }
        setSaving(true);
        const result = changePassword(passData.old, passData.newPw);
        setSaving(false);
        if (result.success) { setEditingPass(false); setPassData({ old: '', newPw: '', confirm: '' }); showMessage('Password changed!'); }
        else showMessage(result.error, 'error');
    };

    const handleDetectLocation = async () => {
        const coords = await detectLocation();
        if (coords) showMessage(`Location detected: ${coords.city || ''}, ${coords.state || ''}`);
    };

    const handleEnableTOTP = async () => {
        setSaving(true);
        await new Promise(r => setTimeout(r, 600));
        const result = updateProfile({ totpEnabled: true, totpSecret });
        setSaving(false);
        if (result.success) {
            setSetup2FA(false);
            showMessage('Authenticator App 2FA Enabled!');
        }
    };

    const TABS = [
        { id: 'profile', label: 'Profile' },
        { id: 'names', label: 'Display Names' },
        { id: 'security', label: 'Security' },
        ...((isProducer || isAdmin) ? [{ id: 'kyc', label: 'KYC Verification' }] : []),
    ];

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div style={{ marginBottom: '16px' }}>
                    <BackButton fallbackPath="/" label="Back to Site" />
                </div>
                {/* Avatar Card */}
                <motion.div className={styles.avatarCard} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                    <img src={user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'U')}&background=D87D4A&color=fff`} alt="" className={styles.avatar} />
                    <div className={styles.avatarInfo}>
                        <div className={styles.avatarName}>
                            {user.name}
                            {user.isVerified && <VerifiedBadge size="md" showLabel />}
                        </div>
                        <span className={styles.roleBadge} data-role={user.role}>{user.role}</span>
                        {user.socialProvider && <span className={styles.socialBadge}>{user.socialProvider === 'google' ? '🔵 Google' : '🔷 Facebook'} Account</span>}
                        <p className={styles.avatarEmail}>{user.email || user.phone}</p>
                        {user.location && <p className={styles.avatarLocation}><MapPin size={13} /> {user.location}</p>}
                    </div>
                    <button className={styles.logoutBtn} onClick={() => { logout(); navigate('/'); }}>
                        <LogOut size={15} /> Sign Out
                    </button>
                </motion.div>

                {/* Feedback */}
                {feedback && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`feedback_${feedback.type}`]}`}>
                        {feedback.msg}
                    </motion.div>
                )}

                {/* Tabs */}
                <div className={styles.tabBar}>
                    {TABS.map(t => (
                        <button key={t.id} className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ''}`} onClick={() => setActiveTab(t.id)}>
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* ── Profile Tab ───────────────────────────────────────── */}
                {activeTab === 'profile' && (
                    <motion.div className={styles.section} key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}><User size={17} /> Account Info</h2>
                            {!editing
                                ? <button className={styles.editBtn} onClick={() => setEditing(true)}><Edit3 size={15} /> Edit</button>
                                : <div className={styles.btnRow}>
                                    <button className={styles.cancelBtn} onClick={() => setEditing(false)}><X size={15} /> Cancel</button>
                                    <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
                                        {saving ? <><Loader size={15} className={styles.spin} /> Saving...</> : <><Save size={15} /> Save</>}
                                    </button>
                                </div>
                            }
                        </div>

                        <div className={styles.infoGrid}>
                            {[
                                { icon: User, label: 'Full Name', field: 'name', type: 'text' },
                                { icon: Mail, label: 'Email', field: 'email', type: 'email' },
                                { icon: MapPin, label: 'Location', field: 'location', type: 'text' },
                                { icon: FileText, label: 'Bio', field: 'bio', type: 'textarea' },
                            ].map(({ icon: Icon, label, field, type }) => (
                                <div key={field} className={styles.infoRow}>
                                    <div className={styles.infoLabel}><Icon size={14} /> {label}</div>
                                    {editing ? (
                                        type === 'textarea'
                                            ? <textarea className={styles.textareaInput} value={editData[field]} onChange={e => setEditData(p => ({ ...p, [field]: e.target.value }))} rows={3} />
                                            : <input className={styles.textInput} type={type} value={editData[field]} onChange={e => setEditData(p => ({ ...p, [field]: e.target.value }))} />
                                    ) : (
                                        <div className={styles.infoValue}>{user[field] || <span className={styles.empty}>—</span>}</div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Location Detect */}
                        <div className={styles.locationDetect}>
                            <button className={styles.detectBtn} onClick={handleDetectLocation} disabled={locLoading}>
                                {locLoading ? <><Loader size={15} className={styles.spin} /> Detecting...</> : <><MapPinIcon size={15} /> Auto-Detect My Location</>}
                            </button>
                            {locError && <p className={styles.locError}>{locError}</p>}
                            {city && !locLoading && <p className={styles.locSuccess}>📍 {city}{locState ? `, ${locState}` : ''}</p>}
                        </div>

                        {/* Phone (read-only) */}
                        <div className={styles.infoRow}>
                            <div className={styles.infoLabel}><Phone size={14} /> Phone</div>
                            <div className={styles.infoValue}>{user.phone || <span className={styles.empty}>—</span>} <span className={styles.readOnlyTag}>Cannot change</span></div>
                        </div>
                    </motion.div>
                )}

                {/* ── Display Names Tab ─────────────────────────────────── */}
                {activeTab === 'names' && (
                    <motion.div className={styles.section} key="names" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}><Globe size={17} /> Multi-Language Profile Names</h2>
                        </div>
                        <p className={styles.sectionDesc}>Your name displayed in each language when users switch languages on the platform.</p>
                        <div className={styles.langNameGrid}>
                            {LANGS.map(lang => (
                                <div key={lang.code} className={styles.langNameRow}>
                                    <label className={styles.langLabel}>{lang.label}</label>
                                    <input
                                        className={styles.textInput}
                                        value={editNames[lang.code] || ''}
                                        onChange={e => setEditNames(p => ({ ...p, [lang.code]: e.target.value }))}
                                        placeholder={`Your name in ${lang.label}`}
                                    />
                                    <button className={styles.langSwitchBtn} onClick={() => setLanguagePreference(lang.code)}>
                                        Use {lang.label}
                                    </button>
                                </div>
                            ))}
                        </div>
                        <button className={styles.saveBtn} onClick={handleSaveNames} disabled={saving} style={{ marginTop: '16px' }}>
                            {saving ? 'Saving...' : <><Save size={15} /> Save All Names</>}
                        </button>
                    </motion.div>
                )}

                {/* ── Security Tab ──────────────────────────────────────── */}
                {activeTab === 'security' && (
                    <motion.div className={styles.section} key="security" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}><Lock size={17} /> Security</h2>
                        </div>
                        {user.socialProvider ? (
                            <div className={styles.socialNote}>
                                <Globe size={16} />
                                <p>Your account is linked to <strong>{user.socialProvider}</strong>. Password change is managed through your social provider.</p>
                            </div>
                        ) : (
                            <>
                                {!editingPass ? (
                                    <button className={styles.editBtn} onClick={() => setEditingPass(true)}><Lock size={14} /> Change Password</button>
                                ) : (
                                    <div className={styles.passForm}>
                                        {[
                                            { key: 'old', label: 'Current Password', ph: '••••••••' },
                                            { key: 'newPw', label: 'New Password', ph: 'Min. 6 characters' },
                                            { key: 'confirm', label: 'Confirm New', ph: 'Repeat new password' },
                                        ].map(({ key, label, ph }) => (
                                            <div key={key} className={styles.infoRow}>
                                                <div className={styles.infoLabel}>{label}</div>
                                                <input className={styles.textInput} type="password" placeholder={ph}
                                                    value={passData[key]} onChange={e => setPassData(p => ({ ...p, [key]: e.target.value }))} />
                                            </div>
                                        ))}
                                        <div className={styles.btnRow}>
                                            <button className={styles.cancelBtn} onClick={() => setEditingPass(false)}>Cancel</button>
                                            <button className={styles.saveBtn} onClick={handleChangePass} disabled={saving}>
                                                {saving ? 'Changing...' : 'Change Password'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        <div className={styles.twoFAInfo} style={{ marginTop: '24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <Shield size={16} style={{ color: '#4CAF50' }} />
                                <strong>SMS Two-Factor Authentication</strong>
                            </div>
                            <p style={{ margin: 0 }}>SMS OTP is currently <strong>active</strong> for your phone number on every login.</p>
                        </div>

                        <div className={styles.twoFAInfo} style={{ marginTop: '16px', background: 'rgba(216, 125, 74, 0.05)', border: '1px solid rgba(216, 125, 74, 0.2)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <Smartphone size={16} style={{ color: 'var(--accent)' }} />
                                <strong>Authenticator App (TOTP)</strong>
                            </div>

                            {user.totpEnabled ? (
                                <p style={{ margin: 0, color: '#4CAF50' }}><CheckCircle size={14} style={{ position: 'relative', top: '2px' }} /> App-based authenticator is enabled.</p>
                            ) : (
                                <>
                                    <p style={{ margin: '0 0 12px 0' }}>For higher security, use an authenticator app (like Google Authenticator) to get verification codes.</p>
                                    {!setup2FA ? (
                                        <button className={styles.saveBtn} onClick={() => setSetup2FA(true)}>Set Up Authenticator App</button>
                                    ) : (
                                        <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', marginTop: '12px' }}>
                                            <p style={{ marginBottom: '12px', fontSize: '13px' }}>1. Scan this QR code with your authenticator app</p>
                                            <div style={{ background: '#fff', padding: '12px', display: 'inline-block', borderRadius: '8px', marginBottom: '12px' }}>
                                                <QRCodeSVG value={`otpauth://totp/WoolBazaar:${user.email}?secret=${totpSecret}&issuer=WoolBazaar`} size={120} />
                                            </div>
                                            <p style={{ marginBottom: '16px', fontSize: '13px', fontFamily: 'monospace' }}>Manual Code: {totpSecret}</p>

                                            <div className={styles.btnRow}>
                                                <button className={styles.cancelBtn} onClick={() => setSetup2FA(false)}>Cancel</button>
                                                <button className={styles.saveBtn} onClick={handleEnableTOTP} disabled={saving}>
                                                    {saving ? 'Verifying...' : 'Verify & Enable'}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </motion.div>
                )}

                {/* ── KYC Tab ───────────────────────────────────────────── */}
                {activeTab === 'kyc' && (
                    <motion.div className={styles.section} key="kyc" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}><Shield size={17} /> KYC Verification</h2>
                        </div>
                        <div className={styles.kycStatusCard} style={{ borderColor: `${kycColor}40` }}>
                            <KycIcon size={32} style={{ color: kycColor }} />
                            <div>
                                <h3 style={{ color: kycColor }}>{kycInfo.label}</h3>
                                <p className={styles.kycDesc}>{kycInfo.desc}</p>
                                {user.kycDocumentType && <p className={styles.kycDocInfo}>Document: <strong>{user.kycDocumentType}</strong> — {user.kycDocumentNumber}</p>}
                                {user.kycSubmittedAt && <p className={styles.kycDocInfo}>Submitted: {new Date(user.kycSubmittedAt).toLocaleString()}</p>}
                                {user.kycRejectionReason && <p className={styles.kycRejectReason}>Rejection reason: {user.kycRejectionReason}</p>}
                            </div>
                        </div>
                        {(user.kycStatus === 'none' || user.kycStatus === 'rejected') && (
                            <Link to="/kyc" className={styles.kycBtn}>
                                <Shield size={15} /> {user.kycStatus === 'rejected' ? 'Resubmit KYC' : 'Start Verification'}
                            </Link>
                        )}
                    </motion.div>
                )}

                {/* Admin Shortcut */}
                {isAdmin && (
                    <Link to="/admin" className={styles.adminLink}>
                        <Shield size={15} /> Admin Panel
                    </Link>
                )}
            </div>
        </div>
    );
};

export default Profile;
