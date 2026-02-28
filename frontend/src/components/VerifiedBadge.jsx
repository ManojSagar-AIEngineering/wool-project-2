import React from 'react';
import { CheckCircle } from 'lucide-react';
import styles from './VerifiedBadge.module.css';

/**
 * VerifiedBadge — shown for users/producers where isVerified === true
 */
const VerifiedBadge = ({ size = 'sm', showLabel = false, className = '' }) => (
    <span className={`${styles.badge} ${styles[size]} ${className}`} title="Verified Producer — KYC approved">
        <CheckCircle size={size === 'lg' ? 18 : size === 'md' ? 15 : 13} />
        {showLabel && <span className={styles.label}>Verified</span>}
    </span>
);

export default VerifiedBadge;
