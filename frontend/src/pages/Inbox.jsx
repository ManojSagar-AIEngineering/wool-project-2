import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Send, User as UserIcon, Bot, ShieldCheck, Clock } from 'lucide-react';
import { getUserThreads, sendMessage } from '../services/chatService';
import styles from './Inbox.module.css';

const Inbox = () => {
    const { user, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [threads, setThreads] = useState([]);
    const [activeThread, setActiveThread] = useState(null);
    const [msgText, setMsgText] = useState('');
    const messagesEndRef = useRef(null);

    const loadThreads = () => {
        if (!user) return;
        const currentThreads = getUserThreads(user.uid);
        setThreads(currentThreads);
        if (activeThread) {
            // Keep active thread updated
            const updatedActive = currentThreads.find(t => t.id === activeThread.id);
            if (updatedActive) setActiveThread(updatedActive);
        } else if (currentThreads.length > 0 && !activeThread) {
            setActiveThread(currentThreads[0]);
        }
    };

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        loadThreads();

        const handleUpdate = () => loadThreads();
        window.addEventListener('wool_chat_update', handleUpdate);
        return () => window.removeEventListener('wool_chat_update', handleUpdate);
    }, [user]);

    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [activeThread?.messages]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!msgText.trim() || !activeThread || !user) return;

        let role = 'user';
        if (isAdmin) role = 'admin';
        else if (activeThread.contextType === 'producer') role = 'producer';

        sendMessage(activeThread.id, user.uid, user.name || user.displayName || 'User', msgText, role);
        setMsgText('');
        loadThreads();
    };

    if (!user) return null;

    return (
        <div className={styles.page}>
            <div className={styles.container}>
                <div className={styles.sidebar}>
                    <div className={styles.sidebarHeader}>
                        <MessageSquare size={20} />
                        <h2>Messages</h2>
                    </div>
                    <div className={styles.threadList}>
                        {threads.length === 0 && <p className={styles.emptyText}>No active conversations.</p>}
                        {threads.map(t => {
                            const lastMsg = t.messages[t.messages.length - 1];
                            const isActive = activeThread?.id === t.id;
                            return (
                                <div key={t.id} className={`${styles.threadItem} ${isActive ? styles.threadActive : ''}`} onClick={() => setActiveThread(t)}>
                                    <div className={styles.threadIcon}>
                                        {t.contextType === 'support' ? <ShieldCheck size={18} /> : <UserIcon size={18} />}
                                    </div>
                                    <div className={styles.threadInfo}>
                                        <div className={styles.threadTop}>
                                            <span className={styles.threadContext}>
                                                {t.contextType === 'support' ? 'Support Ticket' : `Order / Inquiry: ${t.contextId.slice(0, 8)}`}
                                            </span>
                                            {lastMsg && <span className={styles.threadTime}>{new Date(lastMsg.timestamp).toLocaleDateString()}</span>}
                                        </div>
                                        <p className={styles.threadPreview}>{lastMsg ? lastMsg.text : 'No messages yet...'}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className={styles.mainChat}>
                    {activeThread ? (
                        <>
                            <div className={styles.chatHeader}>
                                <h3>
                                    {activeThread.contextType === 'support' ? 'Customer Support Request' : `Conversation: ${activeThread.contextId}`}
                                </h3>
                                <div className={styles.chatMeta}>
                                    <Clock size={14} /> Last updated: {new Date(activeThread.updatedAt).toLocaleString()}
                                </div>
                            </div>

                            <div className={styles.messagesArea}>
                                {activeThread.messages.length === 0 && <p className={styles.emptyText}>Send a message to start the conversation.</p>}
                                {activeThread.messages.map(msg => {
                                    const isMe = msg.senderId === user.uid;
                                    const isBot = msg.sysRole === 'bot';
                                    const isAdminMsg = msg.sysRole === 'admin';
                                    return (
                                        <div key={msg.id} className={`${styles.msgRow} ${isMe ? styles.msgRight : styles.msgLeft}`}>
                                            {!isMe && (
                                                <div className={styles.avatar}>
                                                    {isBot ? <Bot size={14} /> : isAdminMsg ? <ShieldCheck size={14} /> : <UserIcon size={14} />}
                                                </div>
                                            )}
                                            <div className={`${styles.msgBubble} ${isMe ? styles.bubbleMe : isBot ? styles.bubbleBot : isAdminMsg ? styles.bubbleAdmin : styles.bubbleOther}`}>
                                                <div className={styles.msgSender}>{isMe ? 'You' : msg.senderName}</div>
                                                <div className={styles.msgText}>{msg.text}</div>
                                                <div className={styles.msgTime}>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            <form className={styles.inputArea} onSubmit={handleSend}>
                                <input
                                    type="text"
                                    placeholder="Type your message here..."
                                    value={msgText}
                                    onChange={e => setMsgText(e.target.value)}
                                />
                                <button type="submit" disabled={!msgText.trim()}>
                                    <Send size={18} /> {isAdmin ? 'Reply as Admin' : 'Send'}
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className={styles.noSelection}>
                            <MessageSquare size={48} />
                            <h3>Select a conversation</h3>
                            <p>Choose a thread from the sidebar to view your messages.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Inbox;
