import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    uid: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: [true, 'Please add a name'],
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        unique: true,
        sparse: true // Allows nulls/blanks for users who sign up via phone only
    },
    phone: {
        type: String,
        required: [true, 'Please add a phone number'],
        unique: true
    },
    password: {
        type: String,
        required: [true, 'Please add a password'],
        minlength: 6,
        select: false // Never return password hashes in API queries by default
    },
    role: {
        type: String,
        enum: ['customer', 'producer', 'admin'],
        default: 'customer'
    },
    displayNames: {
        en: String,
        kn: String, // Kannada
        mr: String, // Marathi
        te: String  // Telugu
    },
    location: {
        city: String,
        state: String,
        lat: Number,
        lng: Number,
        displayText: String
    },
    photoURL: {
        type: String,
        default: 'https://ui-avatars.com/api/?name=User&background=D87D4A&color=fff'
    },
    // --- KYC / Verification Sub-Schema ---
    isVerified: {
        type: Boolean,
        default: false
    },
    kyc: {
        status: { type: String, enum: ['none', 'pending', 'approved', 'rejected'], default: 'none' },
        documentType: String,
        documentNumber: String,
        rejectionReason: String,
        submittedAt: Date,
        reviewedAt: Date
    },
    // --- Security & Toggles ---
    isBlocked: {
        type: Boolean,
        default: false
    },
    failedOTPAttempts: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Middleware (Encrypt password before saving if modified)
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Method to verify password against hashed DB version
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
