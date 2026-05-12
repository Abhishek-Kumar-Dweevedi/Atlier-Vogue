import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const CartContext = createContext(undefined);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [userId, setUserId] = useState(localStorage.getItem('userId'));

  const fetchCart = useCallback(async () => {
    const currentUserId = localStorage.getItem('userId');
    if (!currentUserId) {
      setItems([]);
      return;
    }
    try {
      const res = await fetch("http://localhost:5000/api/getcart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId })
      });
      const data = await res.json();
      if (res.ok && data?.items && Array.isArray(data.items)) {
        setItems(data.items.map(c => ({
          cartId: c._id,
          id: c.productId?._id,
          name: c.productId?.ProductName || c.productId?.productName || "Unknown Product",
          price: c.productId?.Price || c.productId?.price || 0,
          image: c.productId?.image,
          size: c.Size || "M",
          color: c.color || "Black",
          quantity: c.quantity || 1
        })));
      }
    } catch(err) {
      console.error("Cart fetch error", err);
    }
  }, []);

  useEffect(() => {
    fetchCart();
    
    // Listen for storage changes just in case (login/logout)
    const handleStorageChange = () => {
        const currentUserId = localStorage.getItem('userId');
        if (currentUserId !== userId) {
            setUserId(currentUserId);
            fetchCart();
        }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [fetchCart, userId]);

  const addItem = useCallback(async (item) => {
    const currentUserId = localStorage.getItem('userId');
    if (!currentUserId) {
      window.location.href = '/login';
      return;
    }
    try {
      const existing = items.find((i) => i.id === item.id && i.size === item.size);
      if (existing) {
        await fetch("http://localhost:5000/api/quntityUpdate", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: currentUserId, productId: item.id, quantity: existing.quantity + 1 })
        });
      } else {
        await fetch("http://localhost:5000/api/addToCart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: currentUserId, productId: item.id, Size: item.size })
        });
      }
      fetchCart();
    } catch (err) {
      console.error(err);
    }
  }, [items, fetchCart]);

  const removeItem = useCallback(async (id, size, color, cartId) => {
    const currentUserId = localStorage.getItem('userId');
    if (!id || !currentUserId) return;
    try {
      await fetch("http://localhost:5000/api/removeCart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: currentUserId, productId: id })
      });
      fetchCart();
    } catch (err) {
      console.error(err);
    }
  }, [fetchCart]);

  const updateQuantity = useCallback(async (id, size, color, quantity, cartId) => {
    const currentUserId = localStorage.getItem('userId');
    if (quantity < 1 || !id || !currentUserId) return;
    try {
      await fetch("http://localhost:5000/api/quntityUpdate", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: currentUserId, productId: id, quantity: quantity })
      });
      fetchCart();
    } catch (err) {
      console.error(err);
    }
  }, [fetchCart]);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, subtotal, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};