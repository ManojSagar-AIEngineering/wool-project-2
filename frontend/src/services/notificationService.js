/**
 * Mock Service for Advanced Notifications (Email, SMS, In-App)
 * 
 * Uses localStorage to persist in-app notifications and simulates
 * real-world external communication (Twilio/SMTP) using UI Toasts.
 */

const NOTIFS_KEY = 'wool_notifications';

const getNotifs = () => JSON.parse(localStorage.getItem(NOTIFS_KEY) || '[]');
const saveNotifs = (n) => localStorage.setItem(NOTIFS_KEY, JSON.stringify(n));
const genId = () => `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Creates an in-app notification for a user.
 */
export const createInAppNotification = (userId, title, message, type = 'info', link = null) => {
    const notifs = getNotifs();
    const newNotif = {
        id: genId(),
        userId,
        title,
        message,
        type, // 'info', 'success', 'warning', 'error'
        link,
        read: false,
        createdAt: new Date().toISOString()
    };
    notifs.push(newNotif);
    saveNotifs(notifs);
    return newNotif;
};

/**
 * Fetches all notifications for a specific user.
 */
export const getUserNotifications = (userId) => {
    return getNotifs().filter(n => n.userId === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Fetches the count of unread notifications for a user.
 */
export const getUnreadCount = (userId) => {
    return getNotifs().filter(n => n.userId === userId && !n.read).length;
};

/**
 * Marks a specific notification as read.
 */
export const markAsRead = (notifId) => {
    const notifs = getNotifs();
    const idx = notifs.findIndex(n => n.id === notifId);
    if (idx !== -1) {
        notifs[idx].read = true;
        saveNotifs(notifs);
    }
};

/**
 * Marks all notifications for a user as read.
 */
export const markAllAsRead = (userId) => {
    const notifs = getNotifs();
    notifs.forEach(n => {
        if (n.userId === userId) n.read = true;
    });
    saveNotifs(notifs);
};

// ─── External Simulated Mocks ───────────────────────────────────────────────

/**
 * Simulates sending an SMS via an external provider (e.g. Twilio)
 * In a real app, this hits a backend endpoint securely.
 * Here, we dispatch a custom window event to trigger a global toast.
 */
export const sendMockSMS = (phoneNumber, text) => {
    console.log(`[Twilio Mock] Sending SMS to ${phoneNumber}: ${text}`);
    window.dispatchEvent(new CustomEvent('mock-dispatch', {
        detail: { type: 'sms', target: phoneNumber, message: text }
    }));
};

/**
 * Simulates sending an Email via an external provider (e.g. SendGrid/SMTP)
 */
export const sendMockEmail = (emailAddress, subject, bodyHtml) => {
    console.log(`[SendGrid Mock] Sending Email to ${emailAddress} | Subject: ${subject}`);
    window.dispatchEvent(new CustomEvent('mock-dispatch', {
        detail: { type: 'email', target: emailAddress, message: subject }
    }));
};

/**
 * Convenience wrapper to send all three notification types at once.
 */
export const dispatchMultiChannelAlert = (userId, contactInfo, payload) => {
    // 1. In-App
    if (payload.inApp) {
        createInAppNotification(userId, payload.inApp.title, payload.inApp.message, payload.inApp.type, payload.inApp.link);
    }

    // 2. Email
    if (payload.email && contactInfo?.email) {
        sendMockEmail(contactInfo.email, payload.email.subject, payload.email.body);
    }

    // 3. SMS
    if (payload.sms && contactInfo?.phone) {
        sendMockSMS(contactInfo.phone, payload.sms.text);
    }
};
