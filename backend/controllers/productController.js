import Product from '../models/Product.js';

// @desc    Fetch all active products with optional category/search filters
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res, next) => {
    try {
        const keyword = req.query.keyword ? {
            title: {
                $regex: req.query.keyword,
                $options: 'i',
            }
        } : {};

        const category = req.query.category ? { category: req.query.category } : {};

        const products = await Product.find({ ...keyword, ...category, isActive: true })
            .populate('producerId', 'name photoURL location');

        res.json({ success: true, count: products.length, products });
    } catch (error) {
        next(error);
    }
};

// @desc    Fetch single product by ID
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res, next) => {
    try {
        const product = await Product.findOne({ id: req.params.id })
            .populate('producerId', 'name photoURL location bio');

        if (product && product.isActive) {
            res.json({ success: true, product });
        } else {
            res.status(404).json({ success: false, error: 'Product not found or inactive' });
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new product (Producer only)
// @route   POST /api/products
// @access  Private/Producer
export const createProduct = async (req, res, next) => {
    try {
        const productData = {
            ...req.body,
            id: `prod_${Date.now()}`,
            producerId: req.user.id // Taken from the JWT verified token
        };

        const product = await Product.create(productData);
        res.status(201).json({ success: true, product });

    } catch (error) {
        next(error);
    }
};

// @desc    Atomic Stock Reduction for Checkout Flow
// @route   Internal (Not directly exposed via API route typically, used by Order Flow)
export const deductStock = async (items) => {
    // items = [{ productId, sku, quantity }]
    for (const item of items) {
        const product = await Product.findOne({ id: item.productId });
        if (!product) throw new Error(`Product ${item.productId} not found`);

        if (product.hasVariants && item.sku) {
            const variantIndex = product.variants.findIndex(v => v.sku === item.sku);
            if (variantIndex > -1) {
                if (product.variants[variantIndex].stock < item.quantity) {
                    throw new Error(`Insufficient stock for SKU ${item.sku}`);
                }
                product.variants[variantIndex].stock -= item.quantity;
            } else {
                throw new Error(`Variant SKU ${item.sku} not found`);
            }
        }

        await product.save();
    }
};
