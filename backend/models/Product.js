import mongoose from 'mongoose';

const skuSchema = new mongoose.Schema({
    sku: { type: String, required: true },
    color: { type: String, required: true },
    size: { type: String, required: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    priceOverride: { type: Number }, // Optional price if different from base product
    isActive: { type: Boolean, default: true }
});

const productSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true }, // Legacy string ID migration
    producerId: {
        type: String, // String to match User.uid for now
        required: true,
        ref: 'User'
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    region: { type: String, required: true },

    // Core details
    price: { type: Number, required: true },
    unit: { type: String, required: true },
    minOrder: { type: Number, default: 1 },

    // Physical Characteristics
    breed: { type: String },
    micron: { type: Number },
    stapleLength: { type: Number },
    yieldTarget: { type: Number },

    // Media
    images: [{ type: String }], // Array of URLs

    // Inventory (Variant / SKU System)
    variants: [skuSchema],
    hasVariants: { type: Boolean, default: false },

    // Certifications & Heritage
    certification: [{ type: String }],
    originStory: { type: String },

    // Stats & Status
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true }
}, {
    timestamps: true
});

const Product = mongoose.model('Product', productSchema);
export default Product;
