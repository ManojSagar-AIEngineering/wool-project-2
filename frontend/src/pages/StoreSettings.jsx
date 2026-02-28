import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Store, Upload, Save, Instagram, Phone, Globe, Loader, Eye } from 'lucide-react';
import { getOrCreateStore, saveStore } from '../services/storeService';
import styles from './StoreSettings.module.css';

const fileToBase64 = (f) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });

const PRESET_COLORS = ['#D87D4A', '#4CAF50', '#5C8FDB', '#F59E0B', '#CE93D8', '#F06292', '#26C6DA', '#FF7043'];

const StoreSettings = () => {
    const { user, isProducer, isAdmin } = useAuth();
    const navigate = useNavigate();
    const logoRef = useRef();
    const bannerRef = useRef();

    const [form, setForm] = useState({
        storeName: '', tagline: '', aboutText: '', primaryColor: '#D87D4A',
        logoData: null, bannerData: null,
        socialLinks: { instagram: '', whatsapp: '', website: '' },
    });
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        const store = getOrCreateStore(user.uid, user.name);
        setForm({
            storeName: store.storeName || '', tagline: store.tagline || '', aboutText: store.aboutText || '',
            primaryColor: store.primaryColor || '#D87D4A', logoData: store.logoData || null, bannerData: store.bannerData || null,
            socialLinks: store.socialLinks || { instagram: '', whatsapp: '', website: '' }
        });
    }, [user]);

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 3500); };
    const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
    const setSocial = (k) => (e) => setForm(p => ({ ...p, socialLinks: { ...p.socialLinks, [k]: e.target.value } }));

    const handleLogoUpload = async (e) => { const b64 = await fileToBase64(e.target.files[0]); setForm(p => ({ ...p, logoData: b64 })); };
    const handleBannerUpload = async (e) => { const b64 = await fileToBase64(e.target.files[0]); setForm(p => ({ ...p, bannerData: b64 })); };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        await new Promise(r => setTimeout(r, 500));
        const result = saveStore(user.uid, form);
        setSaving(false);
        if (result.success) msg('Store settings saved! Visible at your public store page.');
        else msg(result.error, 'error');
    };

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.header}>
                    <h1 className={styles.title}><Store size={22} /> Store Settings</h1>
                    <div className={styles.headerBtns}>
                        {user?.uid && <Link to={`/store/${user.uid}`} className={styles.previewBtn}><Eye size={14} /> Preview Store</Link>}
                        <Link to="/producer" className={styles.backBtn}>← Hub</Link>
                    </div>
                </div>

                {feedback && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>{feedback.text}</motion.div>}

                <form className={styles.form} onSubmit={handleSave}>
                    {/* Banner Upload */}
                    <div className={styles.bannerSection}>
                        <div className={styles.bannerPreview} style={{ background: form.bannerData ? `url(${form.bannerData}) center/cover` : `linear-gradient(135deg, ${form.primaryColor}22, ${form.primaryColor}08)`, borderColor: form.primaryColor + '33' }}>
                            <button type="button" className={styles.bannerUploadBtn} onClick={() => bannerRef.current?.click()}>
                                <Upload size={16} /> {form.bannerData ? 'Change Banner' : 'Upload Banner'}
                            </button>
                            {/* Logo overlay */}
                            <div className={styles.logoCircle} style={{ borderColor: form.primaryColor }} onClick={() => logoRef.current?.click()}>
                                {form.logoData
                                    ? <img src={form.logoData} alt="logo" className={styles.logoImg} />
                                    : <span className={styles.logoPlaceholder}>🌿</span>
                                }
                                <div className={styles.logoUploadOverlay}><Upload size={14} /></div>
                            </div>
                        </div>
                        <input ref={bannerRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBannerUpload} />
                        <input ref={logoRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} />
                    </div>

                    <div className={styles.formGrid}>
                        {/* Store Info  */}
                        <div className={styles.section}>
                            <h2 className={styles.sectionTitle}>Store Identity</h2>
                            <div className={styles.field}>
                                <label className={styles.label}>Store Name *</label>
                                <input className={styles.input} value={form.storeName} onChange={set('storeName')} placeholder="My Wool Store" required />
                            </div>
                            <div className={styles.field}>
                                <label className={styles.label}>Tagline</label>
                                <input className={styles.input} value={form.tagline} onChange={set('tagline')} placeholder="Premium wool directly from the farm" />
                            </div>
                            <div className={styles.field}>
                                <label className={styles.label}>About Your Store</label>
                                <textarea className={styles.textarea} rows={4} value={form.aboutText} onChange={set('aboutText')} placeholder="Tell buyers about your farm, process, certifications…" />
                            </div>
                            {/* Color Picker */}
                            <div className={styles.field}>
                                <label className={styles.label}>Brand Color</label>
                                <div className={styles.colorRow}>
                                    {PRESET_COLORS.map(c => (
                                        <button key={c} type="button" className={styles.colorSwatch} style={{ background: c, border: form.primaryColor === c ? `3px solid #fff` : '3px solid transparent' }} onClick={() => setForm(p => ({ ...p, primaryColor: c }))} />
                                    ))}
                                    <input type="color" value={form.primaryColor} onChange={e => setForm(p => ({ ...p, primaryColor: e.target.value }))} className={styles.colorPicker} title="Custom color" />
                                </div>
                            </div>
                        </div>

                        {/* Social Links */}
                        <div className={styles.section}>
                            <h2 className={styles.sectionTitle}>Social & Contact Links</h2>
                            <div className={styles.field}>
                                <label className={styles.label}><Instagram size={13} /> Instagram Handle</label>
                                <input className={styles.input} value={form.socialLinks.instagram} onChange={setSocial('instagram')} placeholder="@yourhandle" />
                            </div>
                            <div className={styles.field}>
                                <label className={styles.label}><Phone size={13} /> WhatsApp Number</label>
                                <input className={styles.input} type="tel" value={form.socialLinks.whatsapp} onChange={setSocial('whatsapp')} placeholder="+91 9876543210" />
                            </div>
                            <div className={styles.field}>
                                <label className={styles.label}><Globe size={13} /> Website URL</label>
                                <input className={styles.input} type="url" value={form.socialLinks.website} onChange={setSocial('website')} placeholder="https://yourwebsite.com" />
                            </div>
                        </div>
                    </div>

                    <div className={styles.formFooter}>
                        <button type="submit" className={styles.saveBtn} disabled={saving}>
                            {saving ? <><Loader size={16} className={styles.spin} /> Saving...</> : <><Save size={16} /> Save Store Settings</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StoreSettings;
