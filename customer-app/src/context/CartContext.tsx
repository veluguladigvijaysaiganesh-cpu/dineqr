import React, { createContext, useContext, useState, useEffect } from 'react';
import { MenuItem, CartItem, Restaurant, RestaurantTable } from 'shared';
import { calculateCartTotals, CartCalculationResult } from 'shared';

interface CartContextType {
  cartItems: CartItem[];
  restaurant: Restaurant | null;
  table: RestaurantTable | null;
  specialInstructions: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'cash';
  totals: CartCalculationResult;
  setRestaurant: (restaurant: Restaurant | null) => void;
  setTable: (table: RestaurantTable | null) => void;
  setSpecialInstructions: (note: string) => void;
  setCustomerName: (name: string) => void;
  setCustomerPhone: (phone: string) => void;
  setCustomerEmail: (email: string) => void;
  setPaymentMethod: (method: 'upi' | 'card' | 'netbanking' | 'cash') => void;
  addToCart: (item: MenuItem, specialNote?: string) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  getItemQuantity: (itemId: string) => number;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'dineqr_cart_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [table, setTable] = useState<RestaurantTable | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [customerName, setCustomerName] = useState(() => localStorage.getItem('dineqr_cust_name') || '');
  const [customerPhone, setCustomerPhone] = useState(() => localStorage.getItem('dineqr_cust_phone') || '');
  const [customerEmail, setCustomerEmail] = useState(() => localStorage.getItem('dineqr_cust_email') || '');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'cash'>(() => {
    return (localStorage.getItem('dineqr_pay_method') as any) || 'upi';
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {}
  }, [cartItems]);

  useEffect(() => {
    if (customerName) localStorage.setItem('dineqr_cust_name', customerName);
  }, [customerName]);

  useEffect(() => {
    if (customerPhone) localStorage.setItem('dineqr_cust_phone', customerPhone);
  }, [customerPhone]);

  useEffect(() => {
    if (customerEmail) localStorage.setItem('dineqr_cust_email', customerEmail);
  }, [customerEmail]);

  useEffect(() => {
    if (paymentMethod) localStorage.setItem('dineqr_pay_method', paymentMethod);
  }, [paymentMethod]);

  const taxRate = restaurant?.tax_rate ?? 5.0;
  const serviceChargeRate = restaurant?.service_charge_rate ?? 0.0;
  const totals = calculateCartTotals(cartItems, taxRate, serviceChargeRate);

  const addToCart = (item: MenuItem, specialNote?: string) => {
    if (!item.is_available) return;
    setCartItems(prev => {
      const existing = prev.find(ci => ci.menuItem.id === item.id);
      if (existing) {
        return prev.map(ci =>
          ci.menuItem.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      }
      return [...prev, { menuItem: item, quantity: 1, special_instructions: specialNote }];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCartItems(prev => prev.filter(ci => ci.menuItem.id !== itemId));
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCartItems(prev => {
      return prev
        .map(ci => {
          if (ci.menuItem.id === itemId) {
            const newQty = ci.quantity + delta;
            return newQty > 0 ? { ...ci, quantity: newQty } : null;
          }
          return ci;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const getItemQuantity = (itemId: string): number => {
    const found = cartItems.find(ci => ci.menuItem.id === itemId);
    return found ? found.quantity : 0;
  };

  const clearCart = () => {
    setCartItems([]);
    setSpecialInstructions('');
    localStorage.removeItem(CART_STORAGE_KEY);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        restaurant,
        table,
        specialInstructions,
        customerName,
        customerPhone,
        customerEmail,
        paymentMethod,
        totals,
        setRestaurant,
        setTable,
        setSpecialInstructions,
        setCustomerName,
        setCustomerPhone,
        setCustomerEmail,
        setPaymentMethod,
        addToCart,
        removeFromCart,
        updateQuantity,
        getItemQuantity,
        clearCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};

