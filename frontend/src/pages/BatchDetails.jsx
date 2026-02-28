import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getBatchById, requestBatch } from '../services/batchService';
import { translateText } from '../services/translatorService';
import { MapPin, Scale, Calendar, User, CheckCircle, Clock, Package, ArrowLeft, Share2, ShoppingCart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import styles from './BatchDetails.module.css';

const TIMELINE = [
    { id: 1, icon: '✂️', title: 'Shearing', desc: 'Wool sheared from local flock.', status: 'done' },
    { id: 2, icon: '🧹', title: 'Cleaning', desc: 'Raw wool sorted and cleaned at farm.', status: 'done' },
    { id: 3, icon: '🏢', title: 'Cooperative', desc: 'Batch pooled & weighed at cooperative centre.', status: 'done' },
    { id: 4, icon: '🏷️', title: 'QR Tagged', desc: 'Unique QR code generated and attached.', status: 'done' },
    { id: 5, icon: '🛒', title: 'Marketplace', desc: 'Listed on WoolBazaar marketplace.', status: 'active' },
    { id: 6, icon: '📦', title: 'Dispatched', desc: 'Awaiting buyer confirmation.', status: 'pending' },
];

const BatchDetails = () => {
    const { id } = useParams();
    const [batch, setBatch] = useState(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);

    // Translation state
    const [timeline, setTimeline] = useState(TIMELINE);
    const [isTranslating, setIsTranslating] = useState(false);
    const [targetLang, setTargetLang] = useState('en');

    const { user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        getBatchById(id).then((data) => { setBatch(data); setLoading(false); });
    }, [id]);

    const handleRequest = async () => {
        if (!user) {
            navigate('/login');
            return;
        }

        // Save real request
        await requestBatch(batch.id, {
            uid: user.uid,
            name: user.displayName || user.email,
        }, batch);

        // Redirect back to marketplace as requested
        navigate('/marketplace', { state: { requestSuccess: batch.id } });
    };

    const handleTranslate = async (langCode) => {
        setTargetLang(langCode);
        if (langCode === 'en') {
            setTimeline(TIMELINE); // Reset to original English
            return;
        }

        setIsTranslating(true);
        try {
            // We translate the Timeline Titles and Descriptions as an example of dynamic data
            const translatedTimeline = await Promise.all(
                TIMELINE.map(async (step) => ({
                    ...step,
                    title: await translateText(step.title, langCode),
                    desc: await translateText(step.desc, langCode)
                }))
            );
            setTimeline(translatedTimeline);
        } catch (error) {
            console.error("Failed to translate batch details");
        } finally {
            setIsTranslating(false);
        }
    };

    const batchUrl = `${window.location.origin}/batch/${id}`;
    const handleShare = () => {
        navigator.clipboard?.writeText(batchUrl).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
    };

    if (loading) return (
        <div className={styles.page}>
            <div className={styles.loadingCenter}>
                <div className={styles.spinner} />
                <p>Loading batch details…</p>
            </div>
        </div>
    );

    if (!batch) return (
        <div className={styles.page}>
            <div className={styles.loadingCenter}>
                <Package size={52} className={styles.notFoundIcon} />
                <h2>Batch #{id} not found</h2>
                <Link to="/marketplace" className="btn-secondary">← Back to Marketplace</Link>
            </div>
        </div>
    );

    const facts = [
        { icon: <Package size={16} />, label: 'Batch ID', value: `#${batch.id}` },
        { icon: <Scale size={16} />, label: 'Weight', value: `${batch.weight} kg` },
        { icon: <MapPin size={16} />, label: 'Origin', value: batch.location },
        { icon: <Calendar size={16} />, label: 'Logged', value: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
        { icon: <User size={16} />, label: 'Farmer', value: batch.farmerName || 'Ramu Gopalappa' },
        { icon: <CheckCircle size={16} />, label: 'Status', value: batch.status || 'Logged' },
    ];

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                {/* Back + Share */}
                <div className={styles.topBar}>
                    <Link to="/marketplace" className={styles.backBtn}>
                        <ArrowLeft size={16} /> Marketplace
                    </Link>
                    <button className={styles.shareBtn} onClick={handleShare}>
                        <Share2 size={16} /> {copied ? 'Link Copied!' : 'Share Batch'}
                    </button>
                </div>

                <div className={styles.layout}>
                    {/* Left: Timeline */}
                    <div className={styles.main}>
                        <div className={styles.batchHeader}>
                            <div className={styles.batchTitleGroup}>
                                <h1 className={styles.batchTitle}>Batch #{batch.id}</h1>
                                <span className={styles.typePill}>{batch.type}</span>
                            </div>

                            {/* Translator Dropdown */}
                            <div className={styles.translateWrapper}>
                                <select
                                    className={styles.translateSelect}
                                    value={targetLang}
                                    onChange={(e) => handleTranslate(e.target.value)}
                                    disabled={isTranslating}
                                >
                                    <option value="en">English (Original)</option>
                                    <option value="kn">ಕನ್ನಡ (Kannada)</option>
                                    <option value="mr">मराठी (Marathi)</option>
                                    <option value="te">తెలుగు (Telugu)</option>
                                </select>
                                {isTranslating && <span className={styles.translateLoading}>Translating...</span>}
                            </div>
                        </div>
                        <p className={styles.batchSub}>Full traceability record — from field to buyer.</p>

                        <div className={styles.timelineCard}>
                            <h2 className={styles.sectionTitle}>Traceability Timeline</h2>
                            <div className={styles.timeline}>
                                {timeline.map((step, i) => (
                                    <motion.div
                                        key={step.id}
                                        className={`${styles.timelineStep} ${styles[`step_${step.status}`]}`}
                                        initial={{ opacity: 0, x: -20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: i * 0.1, duration: 0.4 }}
                                    >
                                        <div className={styles.stepConnector}>
                                            <div className={styles.stepDot}>
                                                {step.status === 'done'
                                                    ? <CheckCircle size={18} />
                                                    : step.status === 'active'
                                                        ? <Clock size={18} />
                                                        : <div className={styles.pendingDot} />
                                                }
                                            </div>
                                            {i < timeline.length - 1 && <div className={`${styles.line} ${step.status === 'done' ? styles.lineDone : ''}`} />}
                                        </div>
                                        <div className={styles.stepContent}>
                                            <span className={styles.stepIcon}>{step.icon}</span>
                                            <div>
                                                <p className={styles.stepTitle}>{step.title}</p>
                                                <p className={styles.stepDesc}>{step.desc}</p>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: QR + Facts */}
                    <div className={styles.sidebar}>
                        {/* QR Card */}
                        <motion.div className={styles.qrCard} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                            <h3 className={styles.qrTitle}>Scan to Verify</h3>
                            <div className={styles.qrBox}>
                                <QRCodeSVG value={batchUrl} size={180} bgColor="transparent" fgColor="#D87D4A" />
                            </div>
                            <p className={styles.qrCaption}>This QR links to the live traceability record for Batch #{id}</p>
                        </motion.div>

                        {/* Facts Card */}
                        <motion.div className={styles.factsCard} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                            <h3 className={styles.factsTitle}>Batch Details</h3>
                            {facts.map(({ icon, label, value }) => (
                                <div key={label} className={styles.factRow}>
                                    <span className={styles.factKey}>{icon}{label}</span>
                                    <span className={styles.factVal}>{value}</span>
                                </div>
                            ))}
                        </motion.div>

                        {batch.photoUrl && (
                            <img src={batch.photoUrl} alt="Batch Photo" className={styles.batchPhoto} />
                        )}

                        {/* Request CTA */}
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }}>
                            <button className={styles.requestBtnLarge} onClick={handleRequest}>
                                <ShoppingCart size={18} />
                                Request to Buy
                            </button>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BatchDetails;
