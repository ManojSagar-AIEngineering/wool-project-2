import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, X, Send, Bot, User as UserIcon, Minimize2 } from 'lucide-react';
import { getOrCreateThread, sendMessage, handleBotReply } from '../services/chatService';
import styles from './ChatWidget.module.css';

const ChatWidget = () => {
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [thread, setThread] = useState(null);
    const [msgText, setMsgText] = useState('');
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef(null);

    // Auto-scroll to bottom of messages
    useEffect(() => {
        if (isOpen && !isMinimized && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [thread?.messages, isOpen, isMinimized]);

    // Initialize or bind to the support thread when opened
    useEffect(() => {
        if (isOpen && user && !thread) {
            // Context 'support' pairs the user with the system/bot or an admin
            const newThread = getOrCreateThread(user.uid, 'admin_group', 'support_thread', 'support');
            setThread(newThread);

            // If new thread has no messages, bot sends a greeting
            if (newThread.messages.length === 0) {
                sendMessage(newThread.id, 'bot_system', 'WoolBazaar AI Assistant', "Hello! I am the WoolBazaar AI Assistant. How can I help you today?", 'bot');
                refreshThread(newThread.id);
            }
        }
    }, [isOpen, user]);

    // Listen to purely local 'storage' events or our custom dispatch to live-update if another tab replies
    useEffect(() => {
        const handleLiveUpdate = (e) => {
            if (thread && e.detail.threadId === thread.id) {
                // Refresh our local copy
                refreshThread(thread.id);
            }
        };
        window.addEventListener('wool_chat_update', handleLiveUpdate);
        return () => window.removeEventListener('wool_chat_update', handleLiveUpdate);
    }, [thread]);

    const refreshThread = (tid) => {
        const tObj = JSON.parse(localStorage.getItem('wool_chat_threads') || '[]').find(t => t.id === tid);
        if (tObj) setThread(tObj);
    };

    const handleSend = (e) => {
        e.preventDefault();
        if (!msgText.trim() || !thread || !user) return;

        sendMessage(thread.id, user.uid, user.displayName || user.name || 'Customer', msgText, 'user');

        // Feed the message to the bot brain if we haven't escalated fully
        // (In a real app we'd check if an admin is 'assigned' yet)
        handleBotReply(thread.id, msgText);

        setMsgText('');
        refreshThread(thread.id);
    };

    if (!user) return null; // Hide widget if not logged in

    return (
        <div className={styles.widgetWrapper}>
            {!isOpen && (
                <button className={styles.fab} onClick={() => { setIsOpen(true); setIsMinimized(false); }}>
                    <MessageSquare size={24} />
                </button>
            )}

            {isOpen && (
                <div className={`${styles.chatWindow} ${isMinimized ? styles.minimized : ''}`}>
                    <div className={styles.chatHeader}>
                        <div className={styles.headInfo}>
                            <Bot size={20} />
                            <div>
                                <h4>Support Chat</h4>
                                <span>AI Bot & Live Agents</span>
                            </div>
                        </div>
                        <div className={styles.headActions}>
                            <button onClick={() => setIsMinimized(!isMinimized)}><Minimize2 size={16} /></button>
                            <button onClick={() => setIsOpen(false)}><X size={18} /></button>
                        </div>
                    </div>

                    {!isMinimized && (
                        <>
                            <div className={styles.messagesArea}>
                                {thread?.messages.length === 0 && <p className={styles.emptyMsg}>Start a conversation...</p>}
                                {thread?.messages.map(msg => {
                                    const isMe = msg.senderId === user.uid;
                                    const isBot = msg.sysRole === 'bot';
                                    return (
                                        <div key={msg.id} className={`${styles.msgRow} ${isMe ? styles.msgRight : styles.msgLeft}`}>
                                            {!isMe && (
                                                <div className={styles.avatar}>
                                                    {isBot ? <Bot size={14} /> : <UserIcon size={14} />}
                                                </div>
                                            )}
                                            <div className={`${styles.msgBubble} ${isMe ? styles.bubbleMe : isBot ? styles.bubbleBot : styles.bubbleAdmin}`}>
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
                                    placeholder="Type your message..."
                                    value={msgText}
                                    onChange={e => setMsgText(e.target.value)}
                                />
                                <button type="submit" disabled={!msgText.trim()}><Send size={18} /></button>
                            </form>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default ChatWidget;
