import React, { createContext, useContext, useState, useEffect } from 'react';
import * as cartService from '../services/cartService';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState([]);
    const [cartTotals, setCartTotals] = useState({ subtotal: 0, itemCount: 0 });

    const refreshCart = () => {
        setCartItems(cartService.getCart());
        setCartTotals(cartService.getCartTotals());
    };

    // Load initial cart
    useEffect(() => {
        refreshCart();

        // Setup listener for storage events (if cart changes in another tab)
        const handleStorage = (e) => {
            if (e.key === 'wool_cart') {
                refreshCart();
            }
        };
        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, []);

    const addToCart = (productId, variantId, quantity, title, price, image, producerId, unit) => {
        const result = cartService.addToCart(productId, variantId, quantity, title, price, image, producerId, unit);
        if (result.success) {
            refreshCart();
        }
        return result;
    };

    const updateQuantity = (itemId, quantity) => {
        const result = cartService.updateCartQuantity(itemId, quantity);
        if (result.success) {
            refreshCart();
        }
        return result;
    };

    const removeFromCart = (itemId) => {
        const result = cartService.removeFromCart(itemId);
        if (result.success) {
            refreshCart();
        }
        return result;
    };

    const clearCart = () => {
        cartService.clearCart();
        refreshCart();
    };

    const value = {
        cartItems,
        cartTotals,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCart
    };

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
