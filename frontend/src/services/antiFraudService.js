import fpPromise from '@fingerprintjs/fingerprintjs';

// ─── Constants ───────────────────────────────────────────────────────────────
const FRAUD_LOGS_KEY = 'fraud_logs';
const FP_CACHE_KEY = 'wool_device_hash';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const getLogs = () => JSON.parse(localStorage.getItem(FRAUD_LOGS_KEY) || '[]');
const saveLog = (log) => {
    const logs = getLogs();
    logs.push({ ...log, timestamp: new Date().toISOString() });
    localStorage.setItem(FRAUD_LOGS_KEY, JSON.stringify(logs.slice(-500))); // keep last 500
};

// ─── Fingerprinting ───────────────────────────────────────────────────────────
/** Returns a persistent, unique hash representing the current hardware/browser */
export const getDeviceFingerprint = async () => {
    try {
        const cached = localStorage.getItem(FP_CACHE_KEY);
        if (cached) return cached;
        const fp = await fpPromise.load();
        const result = await fp.get();
        localStorage.setItem(FP_CACHE_KEY, result.visitorId);
        return result.visitorId;
    } catch (err) {
        console.warn('Fingerprint extraction failed', err);
        return 'UNKNOWN_DEVICE_HASH';
    }
};

// ─── Risk Analysis Engine ─────────────────────────────────────────────────────

export const FRAUD_FLAGS = {
    HIGH_VELOCITY: 'HIGH_VELOCITY',
    DEVICE_MISMATCH: 'DEVICE_MISMATCH',
    BULK_NEW_ACCOUNT: 'BULK_NEW_ACCOUNT',
    LOCATION_ANOMALY: 'LOCATION_ANOMALY'
};

/**
 * Evaluates behavioral patterns during checkout to determine if the transaction
 * exhibits fraudulent markers.
 * 
 * @param {Object} args
 * @param {Object} args.user 
 * @param {Array}  args.cartItems
 * @param {Number} args.totalPrice
 * @param {String} args.shippingState
 * @returns {Object} { isFraud, score, flags[], reason }
 */
export const evaluateTransactionRisk = async ({ user, cartItems, totalPrice, shippingState }) => {
    const deviceHash = await getDeviceFingerprint();
    const flags = [];
    let riskScore = 0; // 0-100 scale

    // 1. Account Age vs Volume Anomaly (Fraudsters make new accounts for large hits)
    if (user && user.createdAt) {
        const ageHours = (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60);
        if (ageHours < 24 && totalPrice > 15000) {
            riskScore += 65;
            flags.push(FRAUD_FLAGS.BULK_NEW_ACCOUNT);
        }
    }

    // 2. Velocity Check (Card testing simulation)
    const recentLogs = getLogs().filter(l => l.deviceHash === deviceHash && (Date.now() - new Date(l.timestamp).getTime()) < 300000); // last 5 min
    const failCount = recentLogs.filter(l => l.action === 'checkout_failed').length;
    if (failCount > 3) {
        riskScore += 80;
        flags.push(FRAUD_FLAGS.HIGH_VELOCITY);
    }

    // 3. Device Analysis
    // In a real backend, we'd check if this deviceHash has been blacklisted.
    const knownFraudDevice = getLogs().some(l => l.deviceHash === deviceHash && l.isFraud === true);
    if (knownFraudDevice) riskScore += 100;

    // Decision
    const isFraud = riskScore >= 80;

    saveLog({
        userId: user?.uid,
        action: isFraud ? 'fraud_blocked' : 'checkout_attempt',
        totalPrice,
        deviceHash,
        riskScore,
        flags,
        isFraud
    });

    if (isFraud) {
        return { isFraud: true, score: Math.min(riskScore, 100), flags, reason: `Transaction halted (Risk Code: ${flags[0]})` };
    }

    return { isFraud: false, score: riskScore, flags: [] };
};

// ─── Basic logging for generic events ─────────────────────────────────────────
export const logSecurityEvent = async (action, userId, data = {}) => {
    const deviceHash = await getDeviceFingerprint();
    saveLog({ action, userId, deviceHash, data });
};
