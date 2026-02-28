import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import VerifiedBadge from './VerifiedBadge';
import {
    LayoutDashboard, ShoppingBag, ShoppingCart, BookOpen, Package,
    LogOut, LogIn, Globe, Menu, X, Layers, UserCircle2, ChevronDown, ShieldCheck, FileSearch, PackageOpen, Bell, Map
} from 'lucide-react';
import { getUserNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../services/notificationService';
import styles from './Navbar.module.css';


const Navbar = () => {
    const { t, i18n } = useTranslation();
    const { user, logout, isAdmin, isProducer, setLanguagePreference } = useAuth();
    const { cartTotals } = useCart();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [userDropdown, setUserDropdown] = useState(false);
    const [notifDropdown, setNotifDropdown] = useState(false);
    const [notifs, setNotifs] = useState([]);
    const [unreadNotifs, setUnreadNotifs] = useState(0);
    const [mockToast, setMockToast] = useState(null); // Simulated Twilio/SendGrid popup
    const dropdownRef = useRef(null);
    const notifRef = useRef(null);

    // Refresh notifications
    const fetchNotifs = () => {
        if (!user) return;
        setNotifs(getUserNotifications(user.uid));
        setUnreadNotifs(getUnreadCount(user.uid));
    };

    useEffect(() => {
        fetchNotifs();
        // Poll every 5s for demo sync across tabs
        const intv = setInterval(fetchNotifs, 5000);
        return () => clearInterval(intv);
    }, [user]);

    // Listener for mock SMS/Email dispatches
    useEffect(() => {
        const handleMock = (e) => {
            const { type, target, message } = e.detail;
            setMockToast({ type, target, message });
            setTimeout(() => setMockToast(null), 4000);
            fetchNotifs(); // Also refresh in-app just in case
        };
        window.addEventListener('mock-dispatch', handleMock);
        return () => window.removeEventListener('mock-dispatch', handleMock);
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setUserDropdown(false);
            }
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setNotifDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleLogout = () => { logout(); navigate('/'); setMenuOpen(false); };

    const navLinks = [
        // Only admins see the main Analytics Dashboard
        ...(user && isAdmin ? [{ to: '/dashboard', icon: <LayoutDashboard size={16} />, label: t('nav_dashboard') }] : []),
        { to: '/marketplace', icon: <ShoppingBag size={16} />, label: t('nav_marketplace') },
        { to: '/directory', icon: <Map size={16} />, label: 'Directory' },
        { to: '/stories', icon: <BookOpen size={16} />, label: 'Stories' },
        { to: '/education', icon: <BookOpen size={16} />, label: 'Education' },
        // Only producers see the Producer Hub link
        ...(user && isProducer ? [{ to: '/producer', icon: <Package size={16} />, label: 'Producer Hub' }] : []),
        ...(user && isAdmin ? [{ to: '/admin', icon: <ShieldCheck size={16} />, label: 'Admin' }] : []),
    ];

    return (
        <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
            <div className={styles.inner}>
                {/* Logo */}
                <Link to="/" className={styles.logo}>
                    <div className={styles.logoIcon}>
                        <Layers size={22} />
                    </div>
                    <span className={styles.logoText}>Wool<span className={styles.logoAccent}>Bazaar</span></span>
                </Link>

                {/* Desktop Nav Links */}
                <div className={styles.links}>
                    {navLinks.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) => `${styles.link} ${isActive ? styles.linkActive : ''}`}
                        >
                            {link.icon}
                            {link.label}
                        </NavLink>
                    ))}
                </div>

                {/* Right Controls */}
                <div className={styles.controls}>
                    {/* Cart Icon */}
                    <Link to="/cart" className={styles.cartIconLink}>
                        <ShoppingCart size={20} />
                        {cartTotals.itemCount > 0 && (
                            <span className={styles.cartBadge}>{cartTotals.itemCount}</span>
                        )}
                    </Link>

                    {/* Notifications (Logged In only) */}
                    {user && (
                        <div className={styles.notifGroup} ref={notifRef}>
                            <button className={styles.notifBtn} onClick={() => setNotifDropdown(!notifDropdown)}>
                                <Bell size={20} />
                                {unreadNotifs > 0 && <span className={styles.notifBadge}>{unreadNotifs}</span>}
                            </button>
                            {notifDropdown && (
                                <div className={styles.notifDropdown}>
                                    <div className={styles.notifHead}>
                                        <h4>Notifications</h4>
                                        {unreadNotifs > 0 && <button onClick={() => { markAllAsRead(user.uid); fetchNotifs(); }}>Mark all read</button>}
                                    </div>
                                    <div className={styles.notifList}>
                                        {notifs.length === 0 && <div className={styles.notifEmpty}>No notifications yet.</div>}
                                        {notifs.map(n => (
                                            <div key={n.id} className={`${styles.notifItem} ${!n.read ? styles.notifUnread : ''}`} onClick={() => { markAsRead(n.id); fetchNotifs(); }}>
                                                <div className={`${styles.nDot} ${styles[`n_${n.type}`]}`} />
                                                <div className={styles.nContent}>
                                                    <strong>{n.title}</strong>
                                                    <p>{n.message}</p>
                                                    <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    {/* Hidden Original Google Translate Element */}
                    <div id="google_translate_element" style={{ display: 'none' }}></div>

                    {/* Custom Language Switcher UI */}
                    <div className={`${styles.customLangSelect} notranslate`}>
                        <Globe size={16} />
                        <select
                            className={styles.langSelectDropdown}
                            onChange={(e) => {
                                const selectedLang = e.target.value;
                                // The most reliable way to force Google Translate from a custom UI
                                // is to set its state cookie directly and reload the page.

                                if (selectedLang === 'en') {
                                    // Clear cookies to revert to original
                                    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
                                    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
                                } else {
                                    // Set translation cookie
                                    document.cookie = `googtrans=/en/${selectedLang}; path=/;`;
                                    document.cookie = `googtrans=/en/${selectedLang}; path=/; domain=${window.location.hostname};`;
                                }

                                window.location.reload();
                            }}
                            defaultValue={(() => {
                                // Try to read current lang from cookie to set default value of select
                                const match = document.cookie.match(/googtrans=\/en\/([^;]+)/);
                                return match ? match[1] : 'en';
                            })()}
                        >
                            <option value="en">English</option>
                            <option value="kn">ಕನ್ನಡ</option>
                            <option value="mr">मराठी</option>
                            <option value="te">తెలుగు</option>
                        </select>
                    </div>

                    {/* Auth Button */}
                    {user ? (
                        <div className={styles.userGroup} ref={dropdownRef}>
                            <button
                                className={styles.userBtn}
                                onClick={() => setUserDropdown(!userDropdown)}
                            >
                                <div className={styles.avatarWrapper}>
                                    <img
                                        src={user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.displayName || 'U')}&background=D87D4A&color=fff`}
                                        alt="avatar"
                                        className={styles.userAvatar}
                                    />
                                    {user.isVerified && <VerifiedBadge size="sm" className={styles.navBadge} />}
                                </div>
                                <span className={styles.roleBadge}>{user.role || 'user'}</span>
                                <ChevronDown size={14} />
                            </button>
                            {userDropdown && (
                                <div className={styles.userDropdown}>
                                    <Link to="/profile" className={styles.dropdownItem} onClick={() => { setUserDropdown(false); }}>
                                        <UserCircle2 size={15} /> My Profile
                                    </Link>
                                    <Link to="/user-orders" className={styles.dropdownItem} onClick={() => { setUserDropdown(false); }}>
                                        <PackageOpen size={15} /> My Orders
                                    </Link>
                                    {isProducer && (
                                        <Link to="/kyc" className={styles.dropdownItem} onClick={() => { setUserDropdown(false); }}>
                                            <FileSearch size={15} /> KYC Verification
                                            {user.kycStatus === 'pending' && <span className={styles.kycPendingDot} />}
                                        </Link>
                                    )}
                                    {isAdmin && (
                                        <Link to="/admin" className={styles.dropdownItem} onClick={() => { setUserDropdown(false); }}>
                                            <ShieldCheck size={15} /> Admin Panel
                                        </Link>
                                    )}
                                    <button className={`${styles.dropdownItem} ${styles.dropdownSignOut}`} onClick={() => { handleLogout(); setUserDropdown(false); }}>
                                        <LogOut size={15} /> Sign Out
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Link to="/login" className={styles.signInBtn}>
                            <LogIn size={16} />
                            Sign In
                        </Link>
                    )}

                    {/* Mobile Hamburger */}
                    <button className={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)}>
                        {menuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </div>

            {/* Mock Global Dispatches (SMS/Email) */}
            {mockToast && (
                <div className={`${styles.mockToast} ${styles[`mt_${mockToast.type}`]}`}>
                    <div className={styles.mtIcon}>{mockToast.type === 'sms' ? '📱' : '✉️'}</div>
                    <div className={styles.mtBody}>
                        <h4>{mockToast.type === 'sms' ? `SMS Sent ` : `Email Sent `}to {mockToast.target}</h4>
                        <p>{mockToast.message}</p>
                    </div>
                </div>
            )}

            {/* Mobile Menu */}
            {menuOpen && (
                <div className={styles.mobileMenu}>
                    {navLinks.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) => `${styles.mobileLink} ${isActive ? styles.linkActive : ''}`}
                            onClick={() => setMenuOpen(false)}
                        >
                            {link.icon}
                            {link.label}
                        </NavLink>
                    ))}
                    {!user && (
                        <Link to="/login" className={styles.mobileSignIn} onClick={() => setMenuOpen(false)}>
                            <LogIn size={16} /> Sign In
                        </Link>
                    )}
                    {user && (
                        <>
                            <Link to="/profile" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>
                                <UserCircle2 size={16} /> My Profile
                            </Link>
                            <Link to="/user-orders" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>
                                <PackageOpen size={16} /> My Orders
                            </Link>
                            <button className={styles.mobileSignOut} onClick={() => { handleLogout(); setMenuOpen(false); }}>
                                <LogOut size={16} /> Sign Out
                            </button>
                        </>
                    )}
                </div>
            )}
        </nav>
    );
};

export default Navbar;
