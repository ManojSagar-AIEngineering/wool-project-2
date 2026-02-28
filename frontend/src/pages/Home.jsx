import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ShieldCheck, TrendingUp, Music, ArrowRight, Star, Users, Package, Globe } from 'lucide-react';
import Footer from '../components/Footer';
import SEO from '../components/SEO';
import styles from './Home.module.css';

const fadeUp = {
    hidden: { opacity: 0, y: 28 },
    show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.6, delay: i * 0.12, ease: [0.4, 0, 0.2, 1] } }),
};

const STATS = [
    { icon: <Users size={22} />, value: '2,400+', label: 'Registered Farmers' },
    { icon: <Package size={22} />, value: '18,000 kg', label: 'Wool Traced' },
    { icon: <Star size={22} />, value: '96%', label: 'Buyer Satisfaction' },
];

const FEATURES = [
    {
        icon: <ShieldCheck size={28} />,
        title: 'End-to-End Traceability',
        desc: 'Every batch carries a QR code—scan it to see the shepherd, the shearing date, the exact village, and every hand it passed through.',
    },
    {
        icon: <TrendingUp size={28} />,
        title: 'Fair & Transparent Trade',
        desc: 'Real-time pricing, cooperative pooling, and direct buyer connections remove middlemen so farmers keep more of every sale.',
    },
    {
        icon: <Music size={28} />,
        title: 'Living Cultural Heritage',
        desc: 'Shepherd stories, local traditions, and breed knowledge preserved digitally—connecting buyers to the soul behind the fibre.',
    },
];

const Home = () => {
    const { t } = useTranslation();

    return (
        <div className={styles.page}>
            <SEO
                title="Home | WoolBazaar - Premium Wool Marketplace"
                description="Discover premium grade wool, connect directly with verified sheepshearers, and secure your supply chain on the global WoolBazaar marketplace."
            />
            {/* ── Hero ─────────────────────────────────────── */}
            <section className={styles.hero}>
                <div className={styles.heroGlow} />
                <div className={styles.heroInner}>
                    <motion.div className={styles.heroContent} variants={fadeUp} initial="hidden" animate="show" custom={0}>
                        <span className={styles.heroBadge}>🐑 South India's Wool Cooperative Network</span>
                        <h1 className={styles.heroTitle}>
                            Trace the Thread.<br />
                            <span className={styles.heroAccent}>Empower the Shepherd.</span>
                        </h1>
                        <p className={styles.heroSubtitle}>
                            WoolBazaar connects farmers, cooperatives, and ethical buyers through a fully transparent, QR-code-backed wool supply chain — honouring a 500-year heritage.
                        </p>
                        <div className={styles.heroCtas}>
                            <Link to="/login" className={`${styles.ctaPrimary} btn-primary`}>
                                Get Started <ArrowRight size={18} />
                            </Link>
                            <Link to="/stories" className={`${styles.ctaSecondary} btn-secondary`}>
                                Explore Stories
                            </Link>
                        </div>
                    </motion.div>

                    <motion.div className={styles.heroVisual} variants={fadeUp} initial="hidden" animate="show" custom={1}>
                        <div className={styles.heroImageCard}>
                            <div className={styles.heroOrb1} />
                            <div className={styles.heroOrb2} />
                            <img
                                src="/home page wool image.jpg"
                                alt="Sheep Herd"
                                className={styles.heroImage}
                            />
                        </div>
                    </motion.div>
                </div>

                {/* Stats Bar */}
                <motion.div className={styles.statsBar} variants={fadeUp} initial="hidden" animate="show" custom={2}>
                    {STATS.map((s, i) => (
                        <div key={i} className={styles.statItem}>
                            <span className={styles.statIcon}>{s.icon}</span>
                            <div>
                                <p className={styles.statValue}>{s.value}</p>
                                <p className={styles.statLabel}>{s.label}</p>
                            </div>
                        </div>
                    ))}
                </motion.div>
            </section>

            {/* ── Features ─────────────────────────────────── */}
            <section className={styles.features}>
                <div className={styles.sectionInner}>
                    <motion.div className={styles.sectionHeader} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
                        <h2 className={styles.sectionTitle}>Why WoolBazaar?</h2>
                        <p className={styles.sectionSub}>A platform built for dignity, transparency, and lasting impact.</p>
                    </motion.div>

                    <div className={styles.featureGrid}>
                        {FEATURES.map((f, i) => (
                            <motion.div
                                key={i}
                                className={styles.featureCard}
                                variants={fadeUp}
                                initial="hidden"
                                whileInView="show"
                                viewport={{ once: true }}
                                custom={i * 0.5}
                                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                            >
                                <div className={styles.featureIcon}>{f.icon}</div>
                                <h3 className={styles.featureTitle}>{f.title}</h3>
                                <p className={styles.featureDesc}>{f.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CTA Banner ───────────────────────────────── */}
            <section className={styles.ctaBanner}>
                <div className={styles.ctaBannerInner}>
                    <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
                        <h2 className={styles.ctaBannerTitle}>Ready to trace your first batch?</h2>
                        <p className={styles.ctaBannerSub}>Join 2,400+ farmers already on the platform.</p>
                        <Link to="/login" className={`${styles.ctaBannerBtn} btn-primary`}>
                            Join the Cooperative <ArrowRight size={18} />
                        </Link>
                    </motion.div>
                </div>
            </section>

            <Footer />
        </div>
    );
};

export default Home;
