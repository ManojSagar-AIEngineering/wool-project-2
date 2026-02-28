/**
 * Mock Service for Multi-party Live Chat & Inbox
 * 
 * Manages Chat Threads between Users, Producers, and Admins.
 * Leverages localStorage cross-tab reactivity via 'storage' events.
 */

const THREADS_KEY = 'wool_chat_threads';

const getThreads = () => JSON.parse(localStorage.getItem(THREADS_KEY) || '[]');
const saveThreads = (t) => localStorage.setItem(THREADS_KEY, JSON.stringify(t));
const genId = () => `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const genThreadId = () => `thread_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Retrieves a thread between a specific user and producer/admin, or creates if not exists.
 * Context can be an Order ID.
 */
export const getOrCreateThread = (participant1Id, participant2Id, contextId = 'general', contextType = 'support') => {
    const threads = getThreads();

    let thread = threads.find(t =>
        t.contextId === contextId &&
        ((t.participants.includes(participant1Id) && t.participants.includes(participant2Id)) ||
            /* If support thread, multiple admins might view it independently, so we just match user + context */
            (contextType === 'support' && t.participants.includes(participant1Id)))
    );

    if (!thread) {
        thread = {
            id: genThreadId(),
            participants: [participant1Id, participant2Id].filter(Boolean),
            contextId,
            contextType, // 'order', 'support', 'producer'
            messages: [],
            updatedAt: new Date().toISOString()
        };
        threads.push(thread);
        saveThreads(threads);
    }

    return thread;
};

/**
 * Fetches a thread by ID
 */
export const getThreadById = (threadId) => {
    return getThreads().find(t => t.id === threadId) || null;
};

/**
 * Fetches all threads for a particular user (inbox)
 */
export const getUserThreads = (userId) => {
    return getThreads()
        .filter(t => t.participants.includes(userId) || userId === 'admin_id') // Admins see support threads conceptually
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
};

/**
 * Sends a message within a thread.
 */
export const sendMessage = (threadId, senderId, senderName, text, sysRole = 'user') => {
    const threads = getThreads();
    const idx = threads.findIndex(t => t.id === threadId);
    if (idx === -1) return null;

    const newMessage = {
        id: genId(),
        senderId,
        senderName,
        sysRole, // 'user', 'producer', 'admin', 'bot'
        text,
        timestamp: new Date().toISOString()
    };

    threads[idx].messages.push(newMessage);
    threads[idx].updatedAt = new Date().toISOString();

    saveThreads(threads);

    // Dispatch a custom event to notify other open tabs of the new message locally
    window.dispatchEvent(new CustomEvent('wool_chat_update', {
        detail: { threadId, message: newMessage }
    }));

    return newMessage;
};

// ─── AI Chatbot Brain ────────────────────────────────────────────────────────

const BOT_ID = 'bot_system';
const BOT_NAME = 'WoolBazaar AI Assistant';

/**
 * Checks if the message can be answered by the AI Chatbot without human escalation.
 */
export const handleBotReply = (threadId, userText) => {
    const lower = userText.toLowerCase();
    let reply = null;

    // Hardcoded AI intent matching
    if (lower.includes('return') || lower.includes('refund')) {
        reply = "Our return policy allows you to request a return within 7 days of delivery. Once the producer approves it, your wallet is automatically refunded. If rejected, it escalates to our Admins. How can I help you with a return today?";
    } else if (lower.includes('shipping') || lower.includes('delivery') || lower.includes('track')) {
        reply = "We offer standard (5-7 days) and express delivery options via Shiprocket, Delhivery, and India Post. You can track your existing orders in real-time natively from the 'My Orders' page.";
    } else if (lower.includes('human') || lower.includes('support') || lower.includes('agent') || lower.includes('admin')) {
        reply = "I understand you'd like to speak with a human support agent. I am escalating this chat. An Admin will join this thread shortly.";
        // Trigger escalation logic conceptually (we'll just append a system note)
    } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('help')) {
        reply = "Hello! I am the WoolBazaar AI Support Assistant. I can help answer questions about shipping, returns, and ordering. How can I assist you?";
    } else {
        reply = "I'm still learning and might not understand that. You can ask me about tracking, returns, and shipping, or say 'speak to agent' to escalate to human support.";
    }

    if (reply) {
        // slight delay to feel human
        setTimeout(() => {
            sendMessage(threadId, BOT_ID, BOT_NAME, reply, 'bot');
        }, 800);
    }
};
