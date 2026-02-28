import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { saveBatch } from '../services/batchService';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Upload, CheckCircle, Loader, QrCode, Tag, Layers } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import styles from './LogBatch.module.css';

import woolData from '../data/woolClassification.json';

const LogBatch = () => {
    const { t } = useTranslation();

    const [form, setForm] = useState({
        type: '', category: '', weight: '', location: '', description: '', photoUrl: '',
    });
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [loading, setLoading] = useState(false);
    const [locating, setLocating] = useState(false);
    const [preview, setPreview] = useState(null);
    const [savedBatch, setSavedBatch] = useState(null);
    const [error, setError] = useState('');

    const detectLocation = () => {
        setLocating(true);
        navigator.geolocation?.getCurrentPosition(
            (pos) => {
                setForm(f => ({ ...f, location: `Lat ${pos.coords.latitude.toFixed(4)}, Lon ${pos.coords.longitude.toFixed(4)}` }));
                setLocating(false);
            },
            () => { setForm(f => ({ ...f, location: 'Location unavailable' })); setLocating(false); }
        );
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const url = URL.createObjectURL(file);
            setPreview(url);
            setForm(f => ({ ...f, photoUrl: url }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!form.type || !form.category || !form.weight || !form.location) { setError('Please fill in all required fields.'); return; }
        setLoading(true);
        try {
            const batch = await saveBatch({ ...form, status: 'Logged' });
            setSavedBatch(batch);
        } catch {
            setError('Failed to save batch. Please try again.');
        }
        setLoading(false);
    };

    if (savedBatch && savedBatch.category) {
        return (
            <div className={styles.page}>
                <div className={styles.successWrap}>
                    <motion.div className={styles.successCard}
                        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                        <CheckCircle size={52} className={styles.successIcon} />
                        <h2 className={styles.successTitle}>Batch Logged!</h2>
                        <p className={styles.successSub}>Batch <strong>#{savedBatch.id}</strong> has been recorded and is ready for the marketplace.</p>

                        <div className={styles.qrWrap}>
                            <QRCodeSVG value={`${window.location.origin}/batch/${savedBatch.id}`} size={160} bgColor="transparent" fgColor="#D87D4A" />
                            <p className={styles.qrCaption}>Scan to trace this batch</p>
                        </div>

                        <div className={styles.batchInfo}>
                            {[
                                ['Category', savedBatch.category || 'N/A'], ['Type', savedBatch.type || 'N/A'], ['Weight', `${savedBatch.weight} kg`],
                                ['Location', savedBatch.location || 'N/A'], ['Status', savedBatch.status || 'Logged'],
                            ].map(([k, v]) => (
                                <div key={k} className={styles.infoRow}>
                                    <span className={styles.infoKey}>{k}</span>
                                    <span className={styles.infoVal}>{v}</span>
                                </div>
                            ))}
                        </div>

                        <button className={styles.newBatchBtn} onClick={() => { setSavedBatch(null); setForm({ type: '', category: '', weight: '', location: '', description: '', photoUrl: '' }); setSelectedCategory(null); setPreview(null); window.scrollTo(0, 0); }}>
                            + Log Another Batch
                        </button>
                    </motion.div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.pageHeader}>
                    <h1 className={styles.pageTitle}>Log Wool Batch</h1>
                    <p className={styles.pageSub}>Record a new batch for traceability and marketplace listing.</p>
                </div>

                <div className={styles.formLayout}>
                    <form onSubmit={handleSubmit} className={styles.form}>
                        {/* Wool Category */}
                        <div className={styles.field}>
                            <label className={styles.label}><Layers size={15} />Wool Category *</label>
                            <div className={styles.typeGrid}>
                                {woolData.categories.map((cat) => (
                                    <button
                                        key={cat.id} type="button"
                                        className={`${styles.typeBtn} ${selectedCategory?.id === cat.id ? styles.typeBtnActive : ''}`}
                                        onClick={() => {
                                            setSelectedCategory(cat);
                                            setForm(f => ({ ...f, category: cat.name, type: '' })); // Reset type when category changes
                                        }}
                                    >
                                        {cat.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Wool Type (Filtered by Category) */}
                        <AnimatePresence>
                            {selectedCategory && (
                                <motion.div
                                    className={styles.field}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                >
                                    <label className={styles.label}><Tag size={15} />Specific Wool Type *</label>
                                    <div className={styles.typeGrid}>
                                        {selectedCategory.sources.flatMap(s => s.wool_types).map((wt) => (
                                            <button
                                                key={wt.id} type="button"
                                                className={`${styles.typeBtn} ${form.type === wt.name ? styles.typeBtnActive : ''}`}
                                                onClick={() => setForm(f => ({ ...f, type: wt.name }))}
                                            >
                                                {wt.name}
                                                <div style={{ fontSize: '10px', opacity: 0.6, marginTop: '2px' }}>{wt.animal_breed}</div>
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Weight */}
                        <div className={styles.field}>
                            <label className={styles.label}>Weight (kg) *</label>
                            <input
                                type="number" min="1" max="10000" step="0.1"
                                className={styles.input}
                                placeholder="e.g. 125"
                                value={form.weight}
                                onChange={(e) => setForm(f => ({ ...f, weight: e.target.value }))}
                                required
                            />
                        </div>

                        {/* Location */}
                        <div className={styles.field}>
                            <label className={styles.label}><MapPin size={15} />Origin Location *</label>
                            <div className={styles.locationRow}>
                                <input
                                    type="text"
                                    className={styles.input}
                                    placeholder="Village, District, State"
                                    value={form.location}
                                    onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
                                    required
                                />
                                <button type="button" className={styles.geoBtn} onClick={detectLocation} disabled={locating}>
                                    {locating ? <Loader size={16} className={styles.spin} /> : <MapPin size={16} />}
                                    {locating ? 'Detecting…' : 'Auto-Detect'}
                                </button>
                            </div>
                        </div>

                        {/* Description */}
                        <div className={styles.field}>
                            <label className={styles.label}>Notes / Description</label>
                            <textarea
                                className={styles.textarea}
                                placeholder="Shearing date, flock size, quality notes…"
                                rows={3}
                                value={form.description}
                                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                            />
                        </div>

                        {/* Photo Upload */}
                        <div className={styles.field}>
                            <label className={styles.label}><Upload size={15} />Batch Photo</label>
                            <label className={styles.photoLabel}>
                                <input type="file" accept="image/*" className={styles.fileInput} onChange={handleImageChange} />
                                <div className={styles.photoPlaceholder}>
                                    {preview
                                        ? <img src={preview} alt="preview" className={styles.photoPreview} />
                                        : <><Upload size={28} /><span>Click to upload photo</span></>
                                    }
                                </div>
                            </label>
                        </div>

                        {error && <p className={styles.error}>{error}</p>}

                        <button type="submit" className={styles.submitBtn} disabled={loading}>
                            {loading
                                ? <><Loader size={18} className={styles.spin} />Saving Batch…</>
                                : <><QrCode size={18} />Save & Generate QR</>
                            }
                        </button>
                    </form>

                    {/* Live Preview */}
                    <div className={styles.previewPanel}>
                        <h3 className={styles.previewTitle}>Batch Preview</h3>
                        <div className={styles.previewCard}>
                            <div className={styles.previewField}>
                                <span className={styles.previewKey}>Category</span>
                                <span className={styles.previewVal}>{form.category || '—'}</span>
                            </div>
                            <div className={styles.previewField}>
                                <span className={styles.previewKey}>Type</span>
                                <span className={styles.previewVal}>{form.type || '—'}</span>
                            </div>
                            <div className={styles.previewField}>
                                <span className={styles.previewKey}>Weight</span>
                                <span className={styles.previewVal}>{form.weight ? `${form.weight} kg` : '—'}</span>
                            </div>
                            <div className={styles.previewField}>
                                <span className={styles.previewKey}>Location</span>
                                <span className={styles.previewVal}>{form.location || '—'}</span>
                            </div>
                            <div className={styles.previewField}>
                                <span className={styles.previewKey}>Status</span>
                                <span className={styles.statusBadge}>Logged</span>
                            </div>
                        </div>
                        {form.category && form.type && form.weight && form.location && (
                            <motion.div className={styles.qrPreview}
                                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                                <p className={styles.qrHint}>QR will be generated on save</p>
                                <div className={styles.qrPlaceholder}><QrCode size={60} className={styles.qrIcon} /></div>
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LogBatch;
