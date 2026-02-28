import apiClient from '../api/apiClient';

export const ROLES = { CUSTOMER: 'customer', PRODUCER: 'producer', ADMIN: 'admin' };
export const ROLE_LABELS = { customer: 'Customer', producer: 'Producer', admin: 'Admin', buyer: 'Customer', farmer: 'Producer', cooperative: 'Producer' };

export const registerUser = async (data) => {
    try {
        const res = await apiClient.post('/auth/register', data);
        if (res.token) localStorage.setItem('wool_token', res.token);
        return res;
    } catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const loginUser = async (data) => {
    try {
        const res = await apiClient.post('/auth/login', data);
        if (res.token) localStorage.setItem('wool_token', res.token);
        return res;
    } catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const socialLoginOrRegister = async (data) => {
    try {
        const res = await apiClient.post('/auth/social', data);
        if (res.token) localStorage.setItem('wool_token', res.token);
        return res;
    } catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const setUserRole = async (uid, role) => {
    try { return await apiClient.put(`/auth/role/${uid}`, { role }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const generateOTP = async (phone, purpose = 'login') => {
    try { return await apiClient.post('/auth/otp/generate', { phone, purpose }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const verifyOTP = async (phone, otp, purpose = 'login') => {
    try { return await apiClient.post('/auth/otp/verify', { phone, otp, purpose }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const requestPasswordReset = async (phone) => {
    try { return await apiClient.post('/auth/password-reset/request', { phone }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const resetPassword = async (phone, otp, newPassword) => {
    try { return await apiClient.post('/auth/password-reset/complete', { phone, otp, newPassword }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const updateProfile = async (uid, updates) => {
    try { return await apiClient.put(`/auth/profile`, updates); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const changePassword = async (uid, oldPassword, newPassword) => {
    try { return await apiClient.put(`/auth/password`, { oldPassword, newPassword }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const updateDisplayName = async (uid, lang, value) => {
    try { return await apiClient.put(`/auth/profile/display-name`, { lang, value }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const updateLanguagePreference = async (uid, lang) => {
    try { return await apiClient.put(`/auth/profile/language`, { lang }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const updateLocationCoords = async (uid, coords) => {
    try { return await apiClient.put(`/auth/profile/location`, { coords }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const submitKYC = async (uid, data) => {
    try { return await apiClient.post(`/auth/kyc`, data); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const getAllUsers = async () => {
    try { const res = await apiClient.get(`/auth/admin/users`); return res.users || []; }
    catch (e) { return []; }
};

export const adminApproveKYC = async (adminUid, targetUid) => {
    try { return await apiClient.put(`/auth/admin/kyc/${targetUid}/approve`); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const adminRejectKYC = async (adminUid, targetUid, reason = '') => {
    try { return await apiClient.put(`/auth/admin/kyc/${targetUid}/reject`, { reason }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const blockUser = async (targetUid, isBlocked) => {
    try { return await apiClient.put(`/auth/admin/users/${targetUid}/block`, { isBlocked }); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const upgradeToProducer = async (targetUid) => {
    try { return await apiClient.put(`/auth/admin/users/${targetUid}/upgrade`); }
    catch (e) { return { success: false, error: e.response?.data?.error || e.message }; }
};

export const getUserById = async (uid) => {
    try { const res = await apiClient.get(`/users/${uid}`); return res.user; }
    catch (e) { return null; }
};

export const ensureAdminExists = async () => { /* Handled on DB init */ };

export const isOTPLocked = async (phone) => {
    try { return await apiClient.get(`/auth/otp/lock-status?phone=${encodeURIComponent(phone)}`); }
    catch (e) { return { locked: false }; }
};

