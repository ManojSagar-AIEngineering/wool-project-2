import React from 'react';
import { Award } from 'lucide-react';
import styles from './HeritageBadge.module.css';

/**
 * HeritageBadge — shown for producers who have passed heritage certification
 */
const HeritageBadge = ({ size = 'sm', showLabel = false, className = '' }) => (
    <span className={`${styles.badge} ${styles[size]} ${className}`} title="Heritage Certified — Verified traditional practices">
        <Award size={size === 'lg' ? 18 : size === 'md' ? 15 : 13} className={styles.icon} />
        {showLabel && <span className={styles.label}>Heritage Certified</span>}
    </span>
);

export default HeritageBadge;
