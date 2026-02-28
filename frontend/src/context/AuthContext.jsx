import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
    GoogleAuthProvider, FacebookAuthProvider,
    signInWithPopup, signOut as firebaseSignOut,
    onAuthStateChanged
} from "firebase/auth";
import { auth, USE_MOCK_DATA } from "../services/firebase";
import {
    registerUser, loginUser, generateOTP, verifyOTP,
    requestPasswordReset, resetPassword as serviceResetPassword,
    updateProfile as serviceUpdateProfile, changePassword as serviceChangePassword,
    getUserById, socialLoginOrRegister, setUserRole,
    updateDisplayName, updateLanguagePreference, updateLocationCoords,
    submitKYC, adminApproveKYC, adminRejectKYC, getAllUsers,
    ensureAdminExists, isOTPLocked, ROLES, blockUser as serviceBlockUser, upgradeToProducer as serviceUpgradeProducer,
} from "../services/authService";
import { useTranslation } from "react-i18next";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// ─── Mock Social Users ─────────────────────────────────────────────────────────
const MOCK_GOOGLE_USER = {
    uid: 'google_mock_001',
    name: 'Priya Patel',
    email: 'priya.patel@gmail.com',
    photoURL: 'https://ui-avatars.com/api/?name=Priya+Patel&background=4285F4&color=fff',
    provider: 'google',
};
const MOCK_FACEBOOK_USER = {
    uid: 'facebook_mock_001',
    name: 'Rajan Kumar',
    email: 'rajan.kumar@outlook.com',
    photoURL: 'https://ui-avatars.com/api/?name=Rajan+Kumar&background=1877F2&color=fff',
    provider: 'facebook',
};

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const { i18n } = useTranslation();

    // Bootstrap: seed admin + restore session
    useEffect(() => {
        ensureAdminExists();
        if (USE_MOCK_DATA) {
            const stored = localStorage.getItem("mockUser");
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    const fresh = parsed.uid ? getUserById(parsed.uid) : null;
                    const active = fresh || parsed;
                    setUser(active);
                    // Restore preferred language
                    if (active.preferredLanguage && active.preferredLanguage !== i18n.language)
                        i18n.changeLanguage(active.preferredLanguage);
                } catch { /* ignore */ }
            }
            setLoading(false);
        } else {
            const unsub = onAuthStateChanged(auth, async (fbUser) => {
                if (fbUser) {
                    const result = socialLoginOrRegister({
                        uid: fbUser.uid, name: fbUser.displayName,
                        email: fbUser.email, photoURL: fbUser.photoURL,
                        provider: fbUser.providerData[0]?.providerId,
                    });
                    persistSession(result.user);
                } else {
                    setUser(null);
                }
                setLoading(false);
            });
            return unsub;
        }
    }, []); // eslint-disable-line

    // ── Session helpers ─────────────────────────────────
    const persistSession = useCallback((userObj) => {
        setUser(userObj);
        localStorage.setItem("mockUser", JSON.stringify(userObj));
    }, []);

    const refreshUser = useCallback(async (uid) => {
        const fresh = await getUserById(uid);
        if (fresh) persistSession(fresh);
        return fresh;
    }, [persistSession]);

    // ── Registration ────────────────────────────────────
    const register = async (formData) => {
        const result = await registerUser(formData);
        if (!result.success) return result;
        const otpResult = await generateOTP(formData.phone, 'register');
        return { success: true, otp: otpResult.otp, expiresAt: otpResult.expiresAt, uid: result.user?.uid || result.uid };
    };

    // ── Sign-in with credentials ────────────────────────
    const signInWithCredentials = async ({ phone, password }) => {
        const lockStatus = await isOTPLocked(phone);
        if (lockStatus?.locked)
            return { success: false, error: `Account locked until ${new Date(lockStatus.until).toLocaleTimeString()}.` };

        const result = await loginUser({ phone, password });
        if (!result.success) return result;
        const otpResult = await generateOTP(phone, 'login');
        if (!otpResult.success) return otpResult;
        return { success: true, user: result.user, otp: otpResult.otp, expiresAt: otpResult.expiresAt };
    };

    // ── OTP Verification ────────────────────────────────
    const verifyAndLogin = async ({ phone, otp, purpose, uid }) => {
        const result = await verifyOTP(phone, otp, purpose);
        if (!result.success) return result;
        const sessionUser = await getUserById(uid);
        if (!sessionUser) return { success: false, error: 'User not found.' };
        persistSession(sessionUser);
        return { success: true, user: sessionUser };
    };

    // ── Social Login ────────────────────────────────────
    const loginWithGoogle = async () => {
        if (!USE_MOCK_DATA) {
            try {
                const provider = new GoogleAuthProvider();
                const cred = await signInWithPopup(auth, provider);
                const fbUser = cred.user;
                const result = socialLoginOrRegister({
                    uid: fbUser.uid, name: fbUser.displayName,
                    email: fbUser.email, photoURL: fbUser.photoURL, provider: 'google',
                });
                persistSession(result.user);
                return { success: true, user: result.user, isNew: result.isNew };
            } catch (err) {
                return { success: false, error: err.message };
            }
        }
        // Mock fallback
        const result = socialLoginOrRegister(MOCK_GOOGLE_USER);
        persistSession(result.user);
        return { success: true, user: result.user, isNew: result.isNew };
    };

    const loginWithFacebook = async () => {
        if (!USE_MOCK_DATA) {
            try {
                const provider = new FacebookAuthProvider();
                const cred = await signInWithPopup(auth, provider);
                const fbUser = cred.user;
                const result = socialLoginOrRegister({
                    uid: fbUser.uid, name: fbUser.displayName,
                    email: fbUser.email, photoURL: fbUser.photoURL, provider: 'facebook',
                });
                persistSession(result.user);
                return { success: true, user: result.user, isNew: result.isNew };
            } catch (err) {
                return { success: false, error: err.message };
            }
        }
        // Mock fallback
        const result = socialLoginOrRegister(MOCK_FACEBOOK_USER);
        persistSession(result.user);
        return { success: true, user: result.user, isNew: result.isNew };
    };

    // ── Role Setup (after social login) ─────────────────
    const completeRoleSetup = async (uid, role) => {
        const result = await setUserRole(uid, role);
        if (result.success) persistSession(result.user);
        return result;
    };

    // ── Legacy quick-login (demo buttons) ───────────────
    const login = async (role) => {
        const normalizedRole = role === 'farmer' || role === 'cooperative' ? ROLES.PRODUCER
            : role === 'buyer' ? ROLES.CUSTOMER : role;
        const mockUser = {
            uid: `mock-${role}-id`,
            email: `${role}@example.com`,
            phone: '',
            name: `${role.charAt(0).toUpperCase() + role.slice(1)} User`,
            displayName: `${role.charAt(0).toUpperCase() + role.slice(1)} User`,
            displayNames: { en: `${role.charAt(0).toUpperCase() + role.slice(1)} User`, kn: '', mr: '', te: '' },
            role: normalizedRole,
            location: 'Karnataka, India',
            preferredLanguage: 'en',
            photoURL: `https://ui-avatars.com/api/?name=${role}&background=D87D4A&color=fff`,
            isVerified: normalizedRole === ROLES.ADMIN,
            kycStatus: normalizedRole === ROLES.ADMIN ? 'approved' : 'none',
            socialProvider: null,
            bio: '',
            locationCoords: null,
            twoFactorEnabled: false,
            createdAt: new Date().toISOString(),
        };
        persistSession(mockUser);
        return mockUser;
    };

    // ── Logout ───────────────────────────────────────────
    const logout = async () => {
        setUser(null);
        localStorage.removeItem("mockUser");
        if (!USE_MOCK_DATA) await firebaseSignOut(auth);
    };

    // ── Forgot Password ──────────────────────────────────
    const forgotPassword = async (phone) => await requestPasswordReset(phone);
    const resetPassword = async (phone, otp, newPw) => await serviceResetPassword(phone, otp, newPw);

    // ── Profile Updates ──────────────────────────────────
    const updateProfile = async (updates) => {
        if (!user?.uid) return { success: false, error: 'Not logged in.' };
        const result = await serviceUpdateProfile(user.uid, updates);
        if (result.success) persistSession(result.user);
        return result;
    };

    const changePassword = async (oldPw, newPw) => {
        if (!user?.uid) return { success: false, error: 'Not logged in.' };
        return await serviceChangePassword(user.uid, oldPw, newPw);
    };

    // ── Multi-lang name ──────────────────────────────────
    const updateDisplayNameLang = async (lang, value) => {
        if (!user?.uid) return { success: false };
        const result = await updateDisplayName(user.uid, lang, value);
        if (result.success) persistSession(result.user);
        return result;
    };

    // ── Language preference ──────────────────────────────
    const setLanguagePreference = async (lang) => {
        i18n.changeLanguage(lang);
        if (!user?.uid) return;
        const result = await updateLanguagePreference(user.uid, lang);
        if (result.success) persistSession(result.user);
    };

    // ── Location ─────────────────────────────────────────
    const saveLocationCoords = async (coords) => {
        if (!user?.uid) return;
        const result = await updateLocationCoords(user.uid, coords);
        if (result.success) persistSession(result.user);
    };

    // ── KYC ──────────────────────────────────────────────
    const submitUserKYC = async (kycData) => {
        if (!user?.uid) return { success: false, error: 'Not logged in.' };
        const result = await submitKYC(user.uid, kycData);
        if (result.success) await refreshUser(user.uid);
        return result;
    };

    // ── Admin ─────────────────────────────────────────────
    const approveKYC = async (targetUid) => {
        if (!user?.uid) return { success: false };
        return await adminApproveKYC(user.uid, targetUid);
    };
    const rejectKYC = async (targetUid, reason) => {
        if (!user?.uid) return { success: false };
        return await adminRejectKYC(user.uid, targetUid, reason);
    };
    const getAdminUsers = async () => (user?.role === ROLES.ADMIN ? await getAllUsers() : []);
    const blockUser = async (targetUid, isBlocked) => {
        if (!user?.uid || user.role !== ROLES.ADMIN) return { success: false };
        return await serviceBlockUser(targetUid, isBlocked);
    };
    const upgradeToProducer = async (targetUid) => {
        if (!user?.uid || user.role !== ROLES.ADMIN) return { success: false };
        return await serviceUpgradeProducer(targetUid);
    };

    // ── Computed helpers ─────────────────────────────────
    const isAdmin = user?.role === ROLES.ADMIN;
    const isProducer = user?.role === ROLES.PRODUCER || user?.role === 'farmer' || user?.role === 'cooperative';
    const isCustomer = user?.role === ROLES.CUSTOMER || user?.role === 'buyer';

    // Get display name for current language
    const getDisplayName = (lang = i18n.language) =>
        user?.displayNames?.[lang] || user?.name || user?.displayName || '';

    const value = {
        user, loading,
        // Auth
        login, logout,
        register, signInWithCredentials, verifyAndLogin,
        loginWithGoogle, loginWithFacebook,
        completeRoleSetup,
        forgotPassword, resetPassword,
        // Profile
        updateProfile, changePassword,
        updateDisplayNameLang, setLanguagePreference, saveLocationCoords,
        // KYC
        submitUserKYC,
        // Admin
        approveKYC, rejectKYC, getAdminUsers, blockUser, upgradeToProducer,
        // Helpers
        isAdmin, isProducer, isCustomer,
        getDisplayName, refreshUser,
        ROLES,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
