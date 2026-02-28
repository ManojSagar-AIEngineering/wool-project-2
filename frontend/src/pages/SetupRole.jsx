import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Tractor, ShoppingBag, ShieldCheck } from 'lucide-react';
import styles from './SetupRole.module.css';

const ROLE_OPTIONS = [
    {
        id: 'customer',
        icon: <ShoppingBag size={32} />,
        label: 'Customer',
        desc: 'Browse the marketplace, request wool batches, and connect with producers.',
        color: '#5C8FDB',
    },
    {
        id: 'producer',
        icon: <Tractor size={32} />,
        label: 'Producer',
        desc: 'Log wool batches, manage listings, and get paid directly by buyers.',
        color: '#D87D4A',
    },
    {
        id: 'admin',
        icon: <ShieldCheck size={32} />,
        label: 'Admin',
        desc: 'Platform management — requires an invite code.',
        color: '#4CAF50',
        requiresCode: true,
    },
];

const ADMIN_INVITE_CODE = 'WOOLBZ_ADMIN_2024'; // Demo code

const SetupRole = () => {
    const { user, completeRoleSetup, ROLES } = useAuth();
    const navigate = useNavigate();

    const [selected, setSelected] = useState('customer');
    const [inviteCode, setInviteCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    if (!user) { navigate('/login'); return null; }
    if (user.role) { navigate('/'); return null; } // Already has role

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (selected === 'admin') {
            if (inviteCode !== ADMIN_INVITE_CODE) {
                setError('Invalid admin invite code.');
                return;
            }
        }

        setLoading(true);
        await new Promise(r => setTimeout(r, 600));
        const result = completeRoleSetup(user.uid, selected);
        setLoading(false);

        if (!result.success) { setError(result.error); return; }

        // Redirect based on role
        const dest = selected === 'producer' ? '/log-batch' : selected === 'admin' ? '/admin' : '/marketplace';
        navigate(dest);
    };

    return (
        <div className={styles.page}>
            <div className={styles.bgOrb1} />
            <div className={styles.bgOrb2} />

            <motion.div className={styles.card} initial={{ opacity: 0, y: 32, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45 }}>
                <div className={styles.header}>
                    <div className={styles.logoMark}>🌿</div>
                    <h2 className={styles.title}>Welcome to WoolBazaar</h2>
                    <p className={styles.subtitle}>You're almost there! Choose how you want to use the platform.</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className={styles.roleGrid}>
                        {ROLE_OPTIONS.map(role => (
                            <motion.button
                                key={role.id}
                                type="button"
                                className={`${styles.roleCard} ${selected === role.id ? styles.roleCardActive : ''}`}
                                style={selected === role.id ? { borderColor: role.color, background: `${role.color}10` } : {}}
                                onClick={() => setSelected(role.id)}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <div className={styles.roleIcon} style={{ color: role.color }}>{role.icon}</div>
                                <h3 className={styles.roleLabel}>{role.label}</h3>
                                <p className={styles.roleDesc}>{role.desc}</p>
                                {role.requiresCode && <span className={styles.roleBadge}>Invite Only</span>}
                            </motion.button>
                        ))}
                    </div>

                    {selected === 'admin' && (
                        <motion.div className={styles.field} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                            <label className={styles.fieldLabel}>Admin Invite Code</label>
                            <input
                                type="text"
                                className={styles.input}
                                placeholder="Enter invite code"
                                value={inviteCode}
                                onChange={e => setInviteCode(e.target.value)}
                            />
                            <p className={styles.hint}>Demo code: <strong>WOOLBZ_ADMIN_2024</strong></p>
                        </motion.div>
                    )}

                    {error && <p className={styles.error}>{error}</p>}

                    <button type="submit" className={styles.btn} disabled={loading}>
                        {loading ? 'Setting up...' : `Continue as ${ROLE_OPTIONS.find(r => r.id === selected)?.label}`}
                    </button>
                </form>
            </motion.div>
        </div>
    );
};

export default SetupRole;
