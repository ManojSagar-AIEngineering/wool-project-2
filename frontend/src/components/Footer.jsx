import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Globe, Instagram, Facebook, Twitter, Youtube, Leaf } from 'lucide-react';
import styles from './Footer.module.css';

const Footer = () => {
    return (
        <footer className={styles.footer}>
            {/* ── Top Band: Help & Subscribe ─────────────────── */}
            <div className={styles.topBand}>
                <div className={styles.helpContent}>
                    <h2 className={styles.helpTitle}>Have a question? Well,<br /> we've got some answers.</h2>
                    <button className="btn-secondary">Go to Help Centre</button>
                </div>

                <div className={styles.subscribeContent}>
                    <h3 className={styles.subscribeTitle}>
                        Yes! Send me exclusive updates, stories, and personalised tips for trading on WoolBazaar.
                    </h3>
                    <form className={styles.subscribeForm} onSubmit={(e) => e.preventDefault()}>
                        <input
                            type="email"
                            placeholder="Enter your email address"
                            className={styles.subscribeInput}
                            required
                        />
                        <button type="submit" className={styles.subscribeSubmit}>Subscribe</button>
                    </form>
                </div>
            </div>

            {/* ── Band 4: Main Links & Bottom ────────────────── */}
            <div className={styles.mainBand}>
                <div className={styles.mainInner}>

                    <div className={styles.gridContainer}>
                        {/* Download App Column */}
                        <div className={styles.appColumn}>
                            <div className={styles.appLogo}>
                                <span className={styles.logoMark}>🐑</span>
                                <div>
                                    <span className={styles.logoText}>Wool</span>Bazaar
                                </div>
                            </div>
                            <p className={styles.appDesc}>Empowering pastoralists and preserving cultural heritage through transparent trade.</p>
                            <button className={styles.downloadBtn}>Download the App</button>
                        </div>

                        {/* Links Columns */}
                        <div className={styles.linksColumn}>
                            <h4 className={styles.columnTitle}>Shop</h4>
                            <Link to="/marketplace" className={styles.footerLink}>Marketplace</Link>
                            <Link to="#" className={styles.footerLink}>Gift cards</Link>
                            <Link to="#" className={styles.footerLink}>Sitemap</Link>
                        </div>

                        <div className={styles.linksColumn}>
                            <h4 className={styles.columnTitle}>Sell</h4>
                            <Link to="/log-batch" className={styles.footerLink}>Log a Batch</Link>
                            <Link to="#" className={styles.footerLink}>Teams</Link>
                            <Link to="#" className={styles.footerLink}>Forums</Link>
                            <Link to="#" className={styles.footerLink}>Affiliates</Link>
                        </div>

                        <div className={styles.linksColumn}>
                            <h4 className={styles.columnTitle}>About</h4>
                            <Link to="/stories" className={styles.footerLink}>Stories</Link>
                            <Link to="/terms" className={styles.footerLink}>Policies</Link>
                            <Link to="/seller-agreement" className={styles.footerLink}>Seller Agreement</Link>
                            <Link to="#" className={styles.footerLink}>Careers</Link>
                        </div>

                        <div className={styles.linksColumn}>
                            <h4 className={styles.columnTitle}>Help</h4>
                            <Link to="#" className={styles.footerLink}>Help Centre</Link>
                            <Link to="/refund" className={styles.footerLink}>Refund Policy</Link>

                            <div className={styles.socialRow}>
                                <a href="#" className={styles.socialIcon}><Instagram size={20} /></a>
                                <a href="#" className={styles.socialIcon}><Facebook size={20} /></a>
                                <a href="#" className={styles.socialIcon}><Twitter size={20} /></a>
                                <a href="#" className={styles.socialIcon}><Youtube size={20} /></a>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Legal Bottom Bar */}
                <div className={styles.legalBar}>
                    <div className={styles.legalInner}>
                        <div className={styles.regionInfo}>
                            <Globe size={16} />
                            <span>India</span>
                            <span className={styles.separator}>|</span>
                            <span>English (IN)</span>
                            <span className={styles.separator}>|</span>
                            <span>₹ (INR)</span>
                        </div>

                        <div className={styles.sustainTag}>
                            <Leaf size={14} /> 100% Ethical & Traceable Trade
                        </div>

                        <div className={styles.legalLinks}>
                            <span>© 2026 WoolBazaar.</span>
                            <Link to="/terms" className={styles.legalLink}>Terms of Use</Link>
                            <Link to="/privacy" className={styles.legalLink}>Privacy</Link>
                            <Link to="/seller-agreement" className={styles.legalLink}>Seller Policy</Link>
                            <Link to="/directory" className={styles.legalLink}>Regions</Link>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
