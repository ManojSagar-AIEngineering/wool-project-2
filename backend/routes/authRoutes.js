import express from 'express';
import { registerUser, loginUser, getUserProfile, generateOTP, verifyOTP, socialLogin } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, getUserProfile);

// Detox stubs
router.post('/otp/generate', generateOTP);
router.post('/otp/verify', verifyOTP);
router.post('/social', socialLogin);

export default router;
