import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
    Plus, Edit3, Trash2, Eye, Package, Upload, Download, CheckCircle,
    AlertTriangle, X, Loader, Image, FileText, RefreshCw, Tag, Award
} from 'lucide-react';
import { checkLowStock, getEffectiveStock } from '../services/productService';
import BackButton from '../components/BackButton';
import styles from './ProductManagement.module.css';
import {
    getProductsByProducer, addProduct, updateProduct, deleteProduct, restoreProduct,
    addVariant, updateVariant, deleteVariant,
    WOOL_CATEGORIES, WOOL_COLORS, WEIGHT_OPTIONS, SIZE_OPTIONS,
    generateSKU, issueCertificate, revokeCertificate,
    bulkUploadCSV, CSV_TEMPLATE
} from '../services/productService';

const fileToBase64 = (f) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });

const StarRating = ({ value }) => (
    <span className={styles.stars}>{'★'.repeat(Math.round(value || 0))}{'☆'.repeat(5 - Math.round(value || 0))}</span>
);
const STOCK_STATUS = (p) => getEffectiveStock(p) === 0 ? 'out' : getEffectiveStock(p) <= p.lowStockThreshold ? 'low' : 'ok';

const emptyForm = {
    title: '', description: '', category: WOOL_CATEGORIES[0], subType: '', price: '',
    stock: '', lowStockThreshold: '10', unit: 'kg', tags: '', images: [],
    images360: [], videoData: null,
};
const emptyCert = { enabled: false, producerName: '', region: '', batchYear: new Date().getFullYear().toString(), woolType: '' };
const emptyVariant = { name: '', color: WOOL_COLORS[0], weight: '1kg', size: 'One Size', sku: '', stock: '', price: '' };

const ProductManagement = () => {
    const { user, isProducer, isAdmin } = useAuth();
    const navigate = useNavigate();
    const csvRef = useRef(); const imgRef = useRef();
    const img360Ref = useRef(); const vidRef = useRef();

    const [tab, setTab] = useState('list');
    const [products, setProducts] = useState([]);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [certForm, setCertForm] = useState(emptyCert);
    const [variants, setVariants] = useState([]);
    const [variantForm, setVariantForm] = useState(emptyVariant);
    const [showVarForm, setShowVarForm] = useState(false);
    const [editVariantId, setEditVariantId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [csvResult, setCsvResult] = useState(null);
    const [showInactive, setShowInactive] = useState(false);
    const [filter, setFilter] = useState('all');
    const [certLoading, setCertLoading] = useState(false);

    const refresh = () => setProducts(getProductsByProducer(user?.uid, true));
    useEffect(() => { if (!user) { navigate('/login'); return; } refresh(); }, [user]);

    const msg = (text, type = 'success') => { setFeedback({ text, type }); setTimeout(() => setFeedback(null), 3500); };

    // Images
    const handleImgUpload = async (e) => {
        const files = Array.from(e.target.files).slice(0, 8 - form.images.length);
        const b64s = await Promise.all(files.map(fileToBase64));
        setForm(p => ({ ...p, images: [...p.images, ...b64s].slice(0, 8) }));
    };
    const removeImg = (i) => setForm(p => ({ ...p, images: p.images.filter((_, j) => j !== i) }));

    // 360° images
    const handle360Upload = async (e) => {
        const files = Array.from(e.target.files).sort((a, b) => a.name.localeCompare(b.name));
        const b64s = await Promise.all(files.slice(0, 36).map(fileToBase64));
        setForm(p => ({ ...p, images360: b64s }));
        msg(`${b64s.length} frames loaded for 360° view`, 'success');
    };

    // Video
    const handleVideoUpload = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        if (file.size > 10 * 1024 * 1024) { msg('Video must be under 10 MB', 'error'); return; }
        const b64 = await fileToBase64(file);
        setForm(p => ({ ...p, videoData: b64 }));
        msg('Video uploaded!');
    };

    // Variant helpers
    const refreshSKU = () => {
        const sku = generateSKU(form.category, variantForm.color?.label, variantForm.weight);
        setVariantForm(v => ({ ...v, sku }));
    };
    const saveVariantLocal = () => {
        if (!variantForm.stock && variantForm.stock !== 0) { msg('Enter stock for this variant', 'error'); return; }
        const newV = {
            ...variantForm,
            sku: variantForm.sku || generateSKU(form.category, variantForm.color?.label, variantForm.weight),
            stock: parseInt(variantForm.stock) || 0,
            price: variantForm.price ? parseFloat(variantForm.price) : null,
            name: variantForm.name || `${variantForm.color?.label} ${variantForm.weight}`,
        };
        if (editVariantId) {
            setVariants(vs => vs.map(v => v.id === editVariantId ? { ...v, ...newV } : v));
            setEditVariantId(null);
        } else {
            setVariants(vs => [...vs, { id: `var_${Date.now()}`, ...newV }]);
        }
        setVariantForm(emptyVariant); setShowVarForm(false);
        msg('Variant saved!');
    };
    const editVariantLocal = (v) => { setVariantForm({ ...v }); setEditVariantId(v.id); setShowVarForm(true); };
    const removeVariantLocal = (id) => setVariants(vs => vs.filter(v => v.id !== id));

    // Submit product
    const handleSubmit = async (e) => {
        e.preventDefault(); setLoading(true);
        await new Promise(r => setTimeout(r, 400));

        const cert = certForm.enabled ? {
            enabled: true, producerName: certForm.producerName, region: certForm.region,
            batchYear: parseInt(certForm.batchYear), woolType: certForm.woolType || form.category,
            certId: `WOOL-CERT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
            issuedAt: new Date().toISOString(),
        } : { enabled: false };

        const payload = { ...form, variants, certificate: cert };

        if (editId) {
            const result = updateProduct(editId, user.uid, payload);
            setLoading(false);
            if (!result.success) { msg(result.error, 'error'); return; }
            msg('Product updated!');
        } else {
            const result = addProduct(user.uid, payload);
            setLoading(false);
            if (!result.success) { msg(result.error, 'error'); return; }
            msg('Product added!');
        }
        setForm(emptyForm); setCertForm(emptyCert); setVariants([]); setEditId(null); setTab('list'); refresh();
    };

    const handleEdit = (p) => {
        setForm({
            title: p.title, description: p.description, category: p.category, subType: p.subType || '',
            price: p.price, stock: p.stock, lowStockThreshold: p.lowStockThreshold, unit: p.unit,
            tags: (p.tags || []).join(', '), images: p.images || [], images360: p.images360 || [], videoData: p.videoData || null,
        });
        setVariants(p.variants || []);
        setCertForm(p.certificate?.enabled ? { ...p.certificate } : emptyCert);
        setEditId(p.id); setTab('add');
    };

    const handleDelete = (p) => { if (!window.confirm(`Archive "${p.title}"?`)) return; deleteProduct(p.id, user.uid); refresh(); msg('Archived.'); };
    const handleRestore = (p) => { restoreProduct(p.id, user.uid); refresh(); msg('Restored!'); };

    const handleCSVUpload = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        const text = await file.text();
        setCsvResult(bulkUploadCSV(user.uid, text)); refresh();
    };

    const downloadTemplate = () => {
        const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'products_template.csv'; a.click();
    };

    const displayed = products.filter(p => {
        if (!showInactive && !p.isActive) return false;
        const ss = STOCK_STATUS(p);
        if (filter === 'low') return ss === 'low';
        if (filter === 'out') return ss === 'out';
        if (filter === 'ok') return ss === 'ok';
        return true;
    });

    return (
        <div className={styles.page}>
            <div className={styles.inner}>
                <div className={styles.header}>
                    <div>
                        <BackButton fallbackPath="/producer" label="Back to Hub" />
                        <h1 className={styles.title}><Package size={24} /> Product Management</h1>
                        <p className={styles.subtitle}>{products.filter(p => p.isActive).length} active listings</p>
                    </div>
                    <Link to="/producer" className={styles.backBtn}>← Hub</Link>
                </div>

                {feedback && (
                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`${styles.feedback} ${styles[`fb_${feedback.type}`]}`}>
                        {feedback.text}
                    </motion.div>
                )}

                {/* Tabs */}
                <div className={styles.tabs}>
                    {[['list', 'My Products'], ['add', editId ? 'Edit Product' : 'Add Product'], ['bulk', 'Bulk Upload CSV']].map(([id, label]) => (
                        <button key={id} className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`}
                            onClick={() => { setTab(id); if (id !== 'add') { setEditId(null); setForm(emptyForm); setVariants([]); setCertForm(emptyCert); } }}>
                            {label}
                        </button>
                    ))}
                </div>

                {/* ── LIST TAB ── */}
                {tab === 'list' && (
                    <div>
                        <div className={styles.listToolbar}>
                            <div className={styles.filterRow}>
                                {['all', 'ok', 'low', 'out'].map(f => (
                                    <button key={f} className={`${styles.filterBtn} ${filter === f ? styles.filterActive : ''}`} onClick={() => setFilter(f)}>
                                        {f === 'all' ? 'All' : f === 'ok' ? 'In Stock' : f === 'low' ? '⚠ Low' : '🔴 Out'}
                                    </button>
                                ))}
                            </div>
                            <label className={styles.inactiveToggle}><input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} /> Show archived</label>
                        </div>
                        <div className={styles.productGrid}>
                            {displayed.map(p => {
                                const ss = STOCK_STATUS(p);
                                return (
                                    <motion.div key={p.id} className={`${styles.productCard} ${!p.isActive ? styles.productInactive : ''}`} layout>
                                        <div className={styles.productImgWrap}>
                                            {p.images?.[0] ? <img src={p.images[0]} alt={p.title} className={styles.productImg} />
                                                : <div className={styles.productImgPlaceholder}><Package size={28} /></div>}
                                            <span className={`${styles.stockBadge} ${styles[`stock_${ss}`]}`}>
                                                {ss === 'ok' ? `${getEffectiveStock(p)} ${p.unit}` : ss === 'low' ? `Low: ${getEffectiveStock(p)}` : 'Out'}
                                            </span>
                                            {p.images360?.length > 0 && <span className={styles.badge360}>360°</span>}
                                            {p.certificate?.enabled && <span className={styles.badgeCert}><Award size={10} /></span>}
                                        </div>
                                        <div className={styles.productInfo}>
                                            <h3 className={styles.productTitle}>{p.title}</h3>
                                            <p className={styles.productCat}>{p.category}</p>
                                            {p.variants?.length > 0 && <p className={styles.variantCount}>{p.variants.length} variant{p.variants.length > 1 ? 's' : ''}</p>}
                                            <div className={styles.productMeta}>
                                                <span className={styles.productPrice}>₹{p.price.toLocaleString()}/{p.unit}</span>
                                                <StarRating value={p.rating} />
                                            </div>
                                            <p className={styles.productStats}>Sold: {p.totalSold || 0} · ₹{(p.totalRevenue || 0).toLocaleString()}</p>
                                        </div>
                                        <div className={styles.productActions}>
                                            <button className={styles.actionBtn} onClick={() => handleEdit(p)} title="Edit"><Edit3 size={15} /></button>
                                            <Link to={`/store/${user.uid}`} className={styles.actionBtn} title="View"><Eye size={15} /></Link>
                                            {p.isActive
                                                ? <button className={`${styles.actionBtn} ${styles.actionDelete}`} onClick={() => handleDelete(p)} title="Archive"><Trash2 size={15} /></button>
                                                : <button className={`${styles.actionBtn} ${styles.actionRestore}`} onClick={() => handleRestore(p)} title="Restore"><CheckCircle size={15} /></button>
                                            }
                                        </div>
                                    </motion.div>
                                );
                            })}
                            {displayed.length === 0 && <div className={styles.emptyState}><Package size={48} /><p>No products. <button className={styles.linkBtn} onClick={() => setTab('add')}>Add your first →</button></p></div>}
                        </div>
                    </div>
                )}

                {/* ── ADD/EDIT TAB ── */}
                {tab === 'add' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={styles.formCard}>
                        <h2 className={styles.formTitle}>{editId ? 'Edit Product' : 'New Product Listing'}</h2>
                        <form className={styles.form} onSubmit={handleSubmit}>

                            {/* Basic Fields */}
                            <div className={styles.sectionLabel}>📦 Basic Information</div>
                            <div className={styles.formGrid}>
                                <div className={styles.field} style={{ gridColumn: '1/-1' }}>
                                    <label className={styles.label}>Product Title *</label>
                                    <input className={styles.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Premium Fine Wool Batch" required />
                                </div>
                                <div className={styles.field} style={{ gridColumn: '1/-1' }}>
                                    <label className={styles.label}>Description</label>
                                    <textarea className={styles.textarea} rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe your product in detail…" />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Category *</label>
                                    <select className={styles.input} value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                                        {WOOL_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Sub-Type / Grade</label>
                                    <input className={styles.input} value={form.subType} onChange={e => setForm(p => ({ ...p, subType: e.target.value }))} placeholder="e.g. Merino Grade A" />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Base Price (₹) *</label>
                                    <input className={styles.input} type="number" min="1" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="1200" required />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Base Stock *</label>
                                    <input className={styles.input} type="number" min="0" value={form.stock} onChange={e => setForm(p => ({ ...p, stock: e.target.value }))} placeholder="50" required />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Unit</label>
                                    <select className={styles.input} value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))}>
                                        {['kg', 'g', 'lb', 'bundle', 'bale'].map(u => <option key={u}>{u}</option>)}
                                    </select>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Low-Stock Threshold</label>
                                    <input className={styles.input} type="number" min="1" value={form.lowStockThreshold} onChange={e => setForm(p => ({ ...p, lowStockThreshold: e.target.value }))} placeholder="10" />
                                </div>
                                <div className={styles.field} style={{ gridColumn: '1/-1' }}>
                                    <label className={styles.label}><Tag size={13} /> Tags (comma-separated)</label>
                                    <input className={styles.input} value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="merino, organic, grade-a" />
                                </div>
                            </div>

                            {/* Images (up to 8) */}
                            <div className={styles.sectionLabel}><Image size={14} /> Product Images <span className={styles.sectionHint}>(up to 8)</span></div>
                            <div className={styles.imageGrid}>
                                {form.images.map((img, i) => (
                                    <div key={i} className={styles.imageThumb}>
                                        <img src={img} alt="" />
                                        <button type="button" className={styles.removeImgBtn} onClick={() => removeImg(i)}><X size={12} /></button>
                                    </div>
                                ))}
                                {form.images.length < 8 && (
                                    <div className={styles.imageUploadBox} onClick={() => imgRef.current?.click()}>
                                        <Upload size={18} /><span>Upload</span>
                                    </div>
                                )}
                            </div>
                            <input ref={imgRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleImgUpload} />

                            {/* 360° Images */}
                            <div className={styles.sectionLabel}>🔄 360° Product Images <span className={styles.sectionHint}>(upload 8–36 frames in rotation order)</span></div>
                            <div className={styles.uploadZone} onClick={() => img360Ref.current?.click()}>
                                <RefreshCw size={26} />
                                {form.images360.length > 0
                                    ? <p><strong>{form.images360.length} frames loaded</strong> — drag viewer on store page to rotate</p>
                                    : <><p>Upload sequential images for 360° rotation</p><small>Sort files by name (e.g. frame001.jpg, frame002.jpg…)</small></>
                                }
                            </div>
                            <input ref={img360Ref} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handle360Upload} />

                            {/* Video */}
                            <div className={styles.sectionLabel}>🎥 Product Video <span className={styles.sectionHint}>(max 10 MB)</span></div>
                            <div className={styles.uploadZone} onClick={() => vidRef.current?.click()}>
                                <Upload size={26} />
                                {form.videoData
                                    ? <p><strong>✅ Video uploaded</strong> — will appear on store page</p>
                                    : <><p>Upload a product demo video (MP4, MOV…)</p><small>Max 10 MB for localStorage demo</small></>
                                }
                            </div>
                            <input ref={vidRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={handleVideoUpload} />

                            {/* Variants */}
                            <div className={styles.sectionLabel}><Package size={14} /> Product Variants <span className={styles.sectionHint}>(color × weight × size — each gets its own stock & SKU)</span></div>
                            {variants.length > 0 && (
                                <div className={styles.variantList}>
                                    {variants.map(v => (
                                        <div key={v.id} className={styles.variantRow}>
                                            {v.color && <span className={styles.colorDot} style={{ background: v.color.hex }} title={v.color.label} />}
                                            <div className={styles.variantInfo}>
                                                <span className={styles.variantName}>{v.name || `${v.color?.label || ''} ${v.weight || ''}`}</span>
                                                <span className={styles.variantSku}>{v.sku}</span>
                                            </div>
                                            <span className={styles.variantStock}>{v.stock} units</span>
                                            {v.price && <span className={styles.variantPrice}>₹{v.price}</span>}
                                            <button type="button" className={styles.variantEditBtn} onClick={() => editVariantLocal(v)}><Edit3 size={13} /></button>
                                            <button type="button" className={styles.variantDelBtn} onClick={() => removeVariantLocal(v.id)}><X size={13} /></button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {showVarForm && (
                                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={styles.variantForm}>
                                    <div className={styles.formGrid}>
                                        <div className={styles.field}>
                                            <label className={styles.label}>Color</label>
                                            <div className={styles.colorSwatches}>
                                                {WOOL_COLORS.map(c => (
                                                    <div key={c.label} title={c.label} className={`${styles.swatch} ${variantForm.color?.label === c.label ? styles.swatchActive : ''}`}
                                                        style={{ background: c.hex }} onClick={() => setVariantForm(v => ({ ...v, color: c }))} />
                                                ))}
                                            </div>
                                            <span className={styles.hint}>{variantForm.color?.label}</span>
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>Weight</label>
                                            <select className={styles.input} value={variantForm.weight} onChange={e => setVariantForm(v => ({ ...v, weight: e.target.value }))}>
                                                {WEIGHT_OPTIONS.map(w => <option key={w}>{w}</option>)}
                                            </select>
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>Size</label>
                                            <select className={styles.input} value={variantForm.size} onChange={e => setVariantForm(v => ({ ...v, size: e.target.value }))}>
                                                {SIZE_OPTIONS.map(s => <option key={s}>{s}</option>)}
                                            </select>
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>Stock *</label>
                                            <input className={styles.input} type="number" min="0" value={variantForm.stock} onChange={e => setVariantForm(v => ({ ...v, stock: e.target.value }))} placeholder="20" />
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>Price Override (₹)</label>
                                            <input className={styles.input} type="number" min="1" value={variantForm.price} onChange={e => setVariantForm(v => ({ ...v, price: e.target.value }))} placeholder="Leave blank to use base price" />
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>SKU <button type="button" className={styles.skuGenBtn} onClick={refreshSKU}>⟳ Generate</button></label>
                                            <input className={styles.input} value={variantForm.sku} onChange={e => setVariantForm(v => ({ ...v, sku: e.target.value }))} placeholder="WOOL-FIN-A4B2-WH-1KG" />
                                        </div>
                                        <div className={styles.field} style={{ gridColumn: '1/-1' }}>
                                            <label className={styles.label}>Variant Name (optional)</label>
                                            <input className={styles.input} value={variantForm.name} onChange={e => setVariantForm(v => ({ ...v, name: e.target.value }))} placeholder={`${variantForm.color?.label} ${variantForm.weight}`} />
                                        </div>
                                    </div>
                                    <div className={styles.variantFormActions}>
                                        <button type="button" className={styles.cancelBtn} onClick={() => { setShowVarForm(false); setEditVariantId(null); setVariantForm(emptyVariant); }}>Cancel</button>
                                        <button type="button" className={styles.submitBtn} onClick={saveVariantLocal}>{editVariantId ? 'Update Variant' : 'Add Variant'}</button>
                                    </div>
                                </motion.div>
                            )}
                            {!showVarForm && (
                                <button type="button" className={styles.addVariantBtn} onClick={() => { setShowVarForm(true); refreshSKU(); }}>
                                    <Plus size={14} /> Add Variant
                                </button>
                            )}

                            {/* Digital Certificate */}
                            <div className={styles.sectionLabel}><Award size={14} /> Digital Certificate of Authenticity</div>
                            <div className={styles.certSection}>
                                <label className={styles.certToggle}>
                                    <input type="checkbox" checked={certForm.enabled} onChange={e => setCertForm(p => ({ ...p, enabled: e.target.checked }))} />
                                    <span>Issue a digital authenticity certificate for this product</span>
                                </label>
                                {certForm.enabled && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={styles.certFields}>
                                        <div className={styles.formGrid}>
                                            <div className={styles.field}>
                                                <label className={styles.label}>Producer Name</label>
                                                <input className={styles.input} value={certForm.producerName} onChange={e => setCertForm(p => ({ ...p, producerName: e.target.value }))} placeholder={user?.name || 'Your name'} />
                                            </div>
                                            <div className={styles.field}>
                                                <label className={styles.label}>Region / Farm Location</label>
                                                <input className={styles.input} value={certForm.region} onChange={e => setCertForm(p => ({ ...p, region: e.target.value }))} placeholder="e.g. Bidar, Karnataka" />
                                            </div>
                                            <div className={styles.field}>
                                                <label className={styles.label}>Batch Year</label>
                                                <input className={styles.input} type="number" value={certForm.batchYear} onChange={e => setCertForm(p => ({ ...p, batchYear: e.target.value }))} placeholder="2024" />
                                            </div>
                                            <div className={styles.field}>
                                                <label className={styles.label}>Wool Type</label>
                                                <input className={styles.input} value={certForm.woolType} onChange={e => setCertForm(p => ({ ...p, woolType: e.target.value }))} placeholder={form.category || 'Fine Wool'} />
                                            </div>
                                        </div>
                                        <p className={styles.certNote}>A unique Certificate ID will be auto-generated when you save the product. Displayed on the public store page.</p>
                                    </motion.div>
                                )}
                            </div>

                            <div className={styles.formActions}>
                                <button type="button" className={styles.cancelBtn} onClick={() => { setTab('list'); setEditId(null); setForm(emptyForm); setVariants([]); setCertForm(emptyCert); }}>Cancel</button>
                                <button type="submit" className={styles.submitBtn} disabled={loading}>
                                    {loading ? <><Loader size={16} className={styles.spin} /> Saving…</> : editId ? 'Update Product' : 'Add Product'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                )}

                {/* ── BULK CSV TAB ── */}
                {tab === 'bulk' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={styles.formCard}>
                        <h2 className={styles.formTitle}>Bulk Upload via CSV</h2>
                        <p className={styles.bulkDesc}>Upload a CSV file to import multiple products at once.</p>
                        <button className={styles.templateBtn} onClick={downloadTemplate}><Download size={15} /> Download CSV Template</button>
                        <div className={styles.csvDropZone} onClick={() => csvRef.current?.click()}>
                            <FileText size={40} /><p>Click to upload your CSV file</p><span>Columns: title, price, stock, category, description, unit, tags</span>
                        </div>
                        <input ref={csvRef} type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={handleCSVUpload} />
                        {csvResult && (
                            <div className={`${styles.csvResult} ${csvResult.imported > 0 ? styles.csvSuccess : styles.csvError}`}>
                                {csvResult.success
                                    ? <><CheckCircle size={18} /> <strong>{csvResult.imported}</strong> products imported!{csvResult.errors.length > 0 && <ul>{csvResult.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}</>
                                    : <><AlertTriangle size={18} /> {csvResult.error}</>
                                }
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
};

export default ProductManagement;
