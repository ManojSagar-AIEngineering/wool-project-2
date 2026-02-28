import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`\n📦 MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`\n⚠️  MongoDB connection failed: ${error.message}`);
        console.warn('   Server will continue in degraded mode (DB features unavailable).\n');
        // Don't exit — let the server serve auth stubs even without a DB
    }
};

export default connectDB;
