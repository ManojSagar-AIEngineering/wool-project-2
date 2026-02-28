import { getProductById } from './productService';

const CART_KEY = 'wool_cart';

export const getCart = () => {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
};

const saveCart = (cart) => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
};

export const addToCart = (productId, variantId, quantity, title, price, image, producerId, unit) => {
    const cart = getCart();

    // Check if product exists to validate stock
    const product = getProductById(productId);
    if (!product) return { success: false, error: 'Product not found.' };

    const activeVariant = variantId ? product.variants?.find(v => v.id === variantId) : null;
    const currentStock = activeVariant ? activeVariant.stock : product.stock;

    if (currentStock < quantity) {
        return { success: false, error: `Only ${currentStock} units available.` };
    }

    const existingItemIndex = cart.findIndex(item => item.productId === productId && item.variantId === variantId);

    if (existingItemIndex > -1) {
        // Check if new quantity exceeds stock
        if (cart[existingItemIndex].quantity + quantity > currentStock) {
            return { success: false, error: `Cannot add more. Only ${currentStock} units available.` };
        }
        cart[existingItemIndex].quantity += quantity;
    } else {
        cart.push({
            id: `cart_item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            productId,
            variantId,
            quantity,
            title,
            price,
            image,
            producerId,
            unit
        });
    }

    saveCart(cart);
    return { success: true, cart };
};

export const updateCartQuantity = (itemId, newQuantity) => {
    const cart = getCart();
    const itemIndex = cart.findIndex(item => item.id === itemId);

    if (itemIndex === -1) return { success: false, error: 'Item not found in cart.' };

    // Stock validation
    const product = getProductById(cart[itemIndex].productId);
    if (product) {
        const variantId = cart[itemIndex].variantId;
        const activeVariant = variantId ? product.variants?.find(v => v.id === variantId) : null;
        const currentStock = activeVariant ? activeVariant.stock : product.stock;

        if (newQuantity > currentStock) {
            return { success: false, error: `Only ${currentStock} units available.` };
        }
    }

    if (newQuantity <= 0) {
        cart.splice(itemIndex, 1);
    } else {
        cart[itemIndex].quantity = newQuantity;
    }

    saveCart(cart);
    return { success: true, cart };
};

export const removeFromCart = (itemId) => {
    const cart = getCart();
    const newCart = cart.filter(item => item.id !== itemId);
    saveCart(newCart);
    return { success: true, cart: newCart };
};

export const clearCart = () => {
    saveCart([]);
    return { success: true, cart: [] };
};

export const getCartTotals = () => {
    const cart = getCart();
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
    return { subtotal, itemCount };
};

export const validateCoupon = (code) => {
    const coupons = {
        'WOOL10': { type: 'percent', value: 10, minAmount: 1000 },
        'SAVE500': { type: 'fixed', value: 500, minAmount: 3000 },
        'FIRSTBUY': { type: 'percent', value: 15, minAmount: 0 },
    };

    const uppercaseCode = code.toUpperCase();
    if (coupons[uppercaseCode]) {
        return { success: true, coupon: { code: uppercaseCode, ...coupons[uppercaseCode] } };
    }
    return { success: false, error: 'Invalid or expired coupon code.' };
};
