import User from '../models/User.js';
import { generateToken } from '../middlewares/authMiddleware.js';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
    try {
        const { name, email, phone, password, role } = req.body;

        // Check for existing user by phone or email
        const userExists = await User.findOne({ $or: [{ email }, { phone }] });
        if (userExists) {
            return res.status(400).json({ success: false, error: 'User with this email or phone already exists' });
        }

        // Generate a custom deterministic UID similar to old logic
        const uid = `usr_${Date.now()}`;

        const user = await User.create({
            uid,
            name,
            email,
            phone,
            password,
            role: role || 'customer',
            displayNames: { en: name }
        });

        if (user) {
            res.status(201).json({
                success: true,
                user: {
                    uid: user.uid,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                },
                token: generateToken(user.uid, user.role)
            });
        } else {
            res.status(400).json({ success: false, error: 'Invalid user data' });
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Auth user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
    try {
        const { phone, password } = req.body;

        // Explicitly select password field to compare since it's `select: false` in Schema
        const user = await User.findOne({ phone }).select('+password');

        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        if (user.isBlocked) {
            return res.status(403).json({ success: false, error: 'Account suspended. Please contact support.' });
        }

        // Compare using Schema method
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        // Strip password before returning
        user.password = undefined;

        res.json({
            success: true,
            user,
            token: generateToken(user.uid, user.role)
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current logged in user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
    try {
        const user = await User.findOne({ uid: req.user.id });
        if (user) {
            res.json({ success: true, user });
        } else {
            res.status(404).json({ success: false, error: 'User not found' });
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Generate a Demo OTP
// @route   POST /api/auth/otp/generate
// @access  Public
export const generateOTP = async (req, res, next) => {
    // Return a static OTP for detox phase testing
    res.json({ success: true, otp: '123456', expiresAt: Date.now() + 5 * 60 * 1000 });
};

// @desc    Verify a Demo OTP
// @route   POST /api/auth/otp/verify
// @access  Public
export const verifyOTP = async (req, res, next) => {
    const { otp } = req.body;
    if (otp === '123456') {
        res.json({ success: true });
    } else {
        res.status(400).json({ success: false, error: 'Invalid OTP. Use 123456.' });
    }
};

// @desc    Social Login Stub
// @route   POST /api/auth/social
// @access  Public
export const socialLogin = async (req, res, next) => {
    // Auto-approve social logins with a dummy token for now
    res.json({ success: true, token: 'demo_social_token', user: req.body });
};
