import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// --- SECURITY & PERFORMANCE MIDDLEWARE ---
// 1. Helmet: Secure HTTP headers
app.use(helmet());

// 2. CORS: Restrict cross-origin resource sharing to the frontend URI specifically
app.use(cors({
    origin: true, // Allow any local port during development
    credentials: true // Allow cookies/authorization headers
}));

// 3. Body Parser: Handle JSON payloads
app.use(express.json());

// 4. Rate Limiting: Prevent DDoS and bot-spam
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per `window`
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Too many requests from this IP, please try again after 15 minutes' }
});
app.use('/api/', apiLimiter);

// 5. Logging: Track incoming HTTP requests
app.use(morgan('dev'));

import authRoutes from './routes/authRoutes.js';
// Note: We will add productRoutes, orderRoutes, and webhookRoutes files later but here is the mount structure:
app.use('/api/auth', authRoutes);

app.get('/api/health', (req, res) => {
    res.status(200).json({ success: true, message: 'WoolBazaar API is running successfully.' });
});

// --- GLOBAL ERROR HANDLER ---
// Catches unhandled errors without crashing the Node instance
app.use((err, req, res, next) => {
    console.error(`[Global Error]: ${err.message}`);
    res.status(err.status || 500).json({
        success: false,
        error: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error'
    });
});

// --- SERVER STARTUP ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`\n🚀 Server initialized on port ${PORT}`);
    console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
});
