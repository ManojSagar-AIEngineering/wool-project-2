import React, { useRef } from 'react';
import styles from './DigitalCertificate.module.css';

/**
 * DigitalCertificate
 * Props:
 *   certificate: { certId, producerName, region, woolType, batchYear, issuedAt }
 *   productTitle: string
 *   onDownload: optional — if not provided, uses built-in canvas download
 */
const DigitalCertificate = ({ certificate, productTitle = '' }) => {
    const cardRef = useRef(null);

    const handleDownload = () => {
        // Build a printable certificate using Canvas API
        const canvas = document.createElement('canvas');
        canvas.width = 1400;
        canvas.height = 980;
        const ctx = canvas.getContext('2d');

        // Background
        const bg = ctx.createLinearGradient(0, 0, 1400, 980);
        bg.addColorStop(0, '#0f0f0f');
        bg.addColorStop(1, '#1a1208');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1400, 980);

        // Gold border
        ctx.strokeStyle = '#C9A84C';
        ctx.lineWidth = 8;
        ctx.strokeRect(24, 24, 1352, 932);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(201,168,76,0.4)';
        ctx.strokeRect(36, 36, 1328, 908);

        // Header strip
        const hdr = ctx.createLinearGradient(0, 0, 1400, 0);
        hdr.addColorStop(0, '#1a0f00');
        hdr.addColorStop(0.5, '#3d2200');
        hdr.addColorStop(1, '#1a0f00');
        ctx.fillStyle = hdr;
        ctx.fillRect(36, 36, 1328, 120);

        // WoolBazaar title
        ctx.fillStyle = '#C9A84C';
        ctx.font = 'bold 52px serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏺 WoolBazaar', 700, 110);

        // Certificate heading
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 64px serif';
        ctx.fillText('Certificate of Authenticity', 700, 240);

        // Gold line
        ctx.fillStyle = '#C9A84C';
        ctx.fillRect(350, 260, 700, 3);

        // Product name
        ctx.fillStyle = '#F5DEB3';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText(productTitle || 'Traditional Wool Product', 700, 330);

        // Body text
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '28px sans-serif';
        ctx.fillText('This certifies that the wool product described herein is', 700, 410);
        ctx.fillText('genuine, traditionally sourced, and meets WoolBazaar quality standards.', 700, 450);

        // Details grid
        const details = [
            ['Producer', certificate.producerName || '—'],
            ['Region', certificate.region || '—'],
            ['Wool Type', certificate.woolType || '—'],
            ['Batch Year', String(certificate.batchYear || new Date().getFullYear())],
            ['Issued On', new Date(certificate.issuedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })],
        ];

        let gy = 530;
        ctx.textAlign = 'left';
        details.forEach(([label, value]) => {
            ctx.fillStyle = '#C9A84C'; ctx.font = 'bold 24px sans-serif';
            ctx.fillText(label + ':', 350, gy);
            ctx.fillStyle = '#FFFFFF'; ctx.font = '24px sans-serif';
            ctx.fillText(value, 600, gy);
            gy += 44;
        });

        // Certificate ID
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(201,168,76,0.6)';
        ctx.font = '18px monospace';
        ctx.fillText(`Certificate ID: ${certificate.certId}`, 700, 800);

        // Seal
        ctx.beginPath();
        ctx.arc(700, 875, 60, 0, Math.PI * 2);
        ctx.strokeStyle = '#C9A84C';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(201,168,76,0.15)';
        ctx.fill();
        ctx.fillStyle = '#C9A84C';
        ctx.font = 'bold 28px serif';
        ctx.fillText('✓ VERIFIED', 700, 885);

        // Verify URL
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '16px sans-serif';
        ctx.fillText(`Verify at: woolbazaar.in/cert/${certificate.certId}`, 700, 950);

        // Download
        const link = document.createElement('a');
        link.download = `WoolBazaar_Certificate_${certificate.certId}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    };

    if (!certificate?.enabled || !certificate?.certId) return null;

    return (
        <div className={styles.container} ref={cardRef}>
            {/* Gold seal */}
            <div className={styles.seal}>
                <div className={styles.sealInner}>
                    <span className={styles.sealCheck}>✓</span>
                    <span className={styles.sealText}>VERIFIED</span>
                </div>
            </div>

            <div className={styles.content}>
                <div className={styles.header}>
                    <div className={styles.headerLeft}>
                        <h3 className={styles.certTitle}>🏺 Certificate of Authenticity</h3>
                        <p className={styles.subtitle}>WoolBazaar Traditional Wool Certification</p>
                    </div>
                    <div className={styles.certIdBadge}>
                        <span className={styles.certIdLabel}>CERT ID</span>
                        <span className={styles.certId}>{certificate.certId}</span>
                    </div>
                </div>

                <div className={styles.divider} />

                <div className={styles.grid}>
                    {[
                        ['Producer', certificate.producerName],
                        ['Region', certificate.region],
                        ['Wool Type', certificate.woolType || 'Traditional Wool'],
                        ['Batch Year', certificate.batchYear],
                        ['Issued On', new Date(certificate.issuedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })],
                    ].map(([label, value]) => value ? (
                        <div key={label} className={styles.field}>
                            <span className={styles.fieldLabel}>{label}</span>
                            <span className={styles.fieldVal}>{value}</span>
                        </div>
                    ) : null)}
                </div>

                <div className={styles.footer}>
                    <span className={styles.verifyUrl}>
                        🔗 woolbazaar.in/cert/{certificate.certId}
                    </span>
                    <button className={styles.downloadBtn} onClick={handleDownload}>
                        ⬇ Download Certificate
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DigitalCertificate;
