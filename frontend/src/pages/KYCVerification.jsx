import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { FileText, Camera, CheckCircle, Upload, ChevronRight, Loader, ArrowLeft, Shield } from 'lucide-react';
import styles from './KYCVerification.module.css';

const DOCUMENT_TYPES = [
    { id: 'aadhaar', label: 'Aadhaar Card', hint: '12-digit Aadhaar number' },
    { id: 'pan', label: 'PAN Card', hint: '10-character PAN (e.g., ABCDE1234F)' },
    { id: 'passport', label: 'Passport', hint: 'Passport number' },
    { id: 'voter', label: 'Voter ID', hint: 'Voter ID card number' },
];

const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
});

const KYCVerification = () => {
    const { user, submitUserKYC } = useAuth();
    const navigate = useNavigate();
    const docUploadRef = useRef();
    const selfieInputRef = useRef();

    const [step, setStep] = useState('doc-type');  // 'doc-type' | 'doc-details' | 'selfie' | 'review' | 'submitted'
    const [kycData, setKycData] = useState({
        documentType: '',
        documentNumber: '',
        documentData: null, // base64
        selfieData: null, // base64
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    if (!user) { navigate('/login'); return null; }

    const selectedDoc = DOCUMENT_TYPES.find(d => d.id === kycData.documentType);
    const steps = ['doc-type', 'doc-details', 'selfie', 'review'];
    const stepIdx = steps.indexOf(step);

    const handleFileUpload = async (e, field) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { setError('File must be under 5MB.'); return; }
        const base64 = await fileToBase64(file);
        setKycData(p => ({ ...p, [field]: base64 }));
        setError('');
    };

    const handleSubmit = async () => {
        setLoading(true);
        await new Promise(r => setTimeout(r, 800));
        const result = submitUserKYC(kycData);
        setLoading(false);
        if (!result.success) { setError(result.error); return; }
        setStep('submitted');
    };

    return (
        <div className={styles.page}>
            <div className={styles.bgOrb} />
            <div className={styles.inner}>
                {/* Header */}
                <div className={styles.pageHeader}>
                    <h1 className={styles.title}><Shield size={26} /> Producer Verification (KYC)</h1>
                    <p className={styles.subtitle}>Verify your identity to become a trusted producer and unlock sales features.</p>
                </div>

                {/* Progress Steps */}
                {step !== 'submitted' && (
                    <div className={styles.stepBar}>
                        {['Choose Document', 'Document Details', 'Take Selfie', 'Review & Submit'].map((label, i) => (
                            <div key={i} className={`${styles.stepItem} ${i <= stepIdx ? styles.stepActive : ''} ${i < stepIdx ? styles.stepDone : ''}`}>
                                <div className={styles.stepCircle}>{i < stepIdx ? <CheckCircle size={16} /> : i + 1}</div>
                                <span className={styles.stepLabel}>{label}</span>
                                {i < 3 && <div className={styles.stepLine} />}
                            </div>
                        ))}
                    </div>
                )}

                <motion.div className={styles.card} layout>
                    <AnimatePresence mode="wait">
                        {step === 'doc-type' && (
                            <motion.div key="doc-type" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                                <h2 className={styles.cardTitle}>Select Document Type</h2>
                                <p className={styles.cardSub}>Choose a government-issued photo ID for KYC verification.</p>
                                <div className={styles.docGrid}>
                                    {DOCUMENT_TYPES.map(doc => (
                                        <button
                                            key={doc.id}
                                            className={`${styles.docCard} ${kycData.documentType === doc.id ? styles.docCardActive : ''}`}
                                            onClick={() => setKycData(p => ({ ...p, documentType: doc.id }))}
                                        >
                                            <FileText size={22} />
                                            <span>{doc.label}</span>
                                        </button>
                                    ))}
                                </div>
                                <button className={styles.nextBtn} disabled={!kycData.documentType} onClick={() => setStep('doc-details')}>
                                    Continue <ChevronRight size={17} />
                                </button>
                            </motion.div>
                        )}

                        {step === 'doc-details' && (
                            <motion.div key="doc-details" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                                <h2 className={styles.cardTitle}>Enter {selectedDoc?.label} Details</h2>
                                <p className={styles.cardSub}>{selectedDoc?.hint}</p>
                                <div className={styles.field}>
                                    <label className={styles.fieldLabel}>Document Number</label>
                                    <input
                                        type="text"
                                        className={styles.input}
                                        placeholder={selectedDoc?.hint}
                                        value={kycData.documentNumber}
                                        onChange={e => setKycData(p => ({ ...p, documentNumber: e.target.value }))}
                                    />
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.fieldLabel}>Upload Document Photo <span className={styles.optionalTag}>Optional in demo</span></label>
                                    <div className={styles.uploadBox} onClick={() => docUploadRef.current?.click()}>
                                        {kycData.documentData
                                            ? <><CheckCircle size={22} style={{ color: 'var(--success)' }} /> Document uploaded</>
                                            : <><Upload size={22} /> Click to upload (JPG/PNG, max 5MB)</>
                                        }
                                    </div>
                                    <input ref={docUploadRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFileUpload(e, 'documentData')} />
                                </div>
                                {error && <p className={styles.error}>{error}</p>}
                                <div className={styles.navRow}>
                                    <button className={styles.backBtn} onClick={() => setStep('doc-type')}><ArrowLeft size={15} /> Back</button>
                                    <button className={styles.nextBtn} disabled={!kycData.documentNumber} onClick={() => setStep('selfie')}>
                                        Continue <ChevronRight size={17} />
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {step === 'selfie' && (
                            <motion.div key="selfie" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                                <h2 className={styles.cardTitle}>Selfie Verification</h2>
                                <p className={styles.cardSub}>Take or upload a clear selfie holding your document for identity matching.</p>
                                <div className={styles.selfieBox} onClick={() => selfieInputRef.current?.click()}>
                                    {kycData.selfieData
                                        ? <img src={kycData.selfieData} alt="Selfie preview" className={styles.selfiePreview} />
                                        : (
                                            <div className={styles.selfiePrompt}>
                                                <Camera size={48} />
                                                <p>Click to upload selfie with document</p>
                                                <span>JPG/PNG, max 5MB</span>
                                            </div>
                                        )
                                    }
                                </div>
                                <input ref={selfieInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFileUpload(e, 'selfieData')} />
                                {error && <p className={styles.error}>{error}</p>}
                                <div className={styles.navRow}>
                                    <button className={styles.backBtn} onClick={() => setStep('doc-details')}><ArrowLeft size={15} /> Back</button>
                                    <button className={styles.nextBtn} onClick={() => setStep('review')}>
                                        Review & Submit <ChevronRight size={17} />
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {step === 'review' && (
                            <motion.div key="review" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
                                <h2 className={styles.cardTitle}>Review Your Submission</h2>
                                <div className={styles.reviewList}>
                                    <div className={styles.reviewRow}><span>Document Type</span><strong>{selectedDoc?.label}</strong></div>
                                    <div className={styles.reviewRow}><span>Document Number</span><strong>{kycData.documentNumber}</strong></div>
                                    <div className={styles.reviewRow}><span>Document Photo</span><strong>{kycData.documentData ? '✓ Uploaded' : 'Skipped'}</strong></div>
                                    <div className={styles.reviewRow}><span>Selfie</span><strong>{kycData.selfieData ? '✓ Uploaded' : 'Skipped'}</strong></div>
                                </div>
                                <div className={styles.disclaimer}>
                                    <Shield size={14} /> Your data is stored securely and used only for verification purposes.
                                </div>
                                {error && <p className={styles.error}>{error}</p>}
                                <div className={styles.navRow}>
                                    <button className={styles.backBtn} onClick={() => setStep('selfie')}><ArrowLeft size={15} /> Back</button>
                                    <button className={styles.submitBtn} onClick={handleSubmit} disabled={loading}>
                                        {loading ? <><Loader size={17} className={styles.spin} /> Submitting...</> : 'Submit for Review'}
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {step === 'submitted' && (
                            <motion.div key="submitted" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={styles.successBox}>
                                <div className={styles.successIcon}><CheckCircle size={64} /></div>
                                <h2>KYC Submitted!</h2>
                                <p>Your verification is under review. You'll be notified once approved. This typically takes 1–2 business days.</p>
                                <button className={styles.nextBtn} onClick={() => navigate('/profile')}>Go to Profile</button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
};

export default KYCVerification;
