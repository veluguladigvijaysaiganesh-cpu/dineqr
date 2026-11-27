import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { dbClient, formatINR } from 'shared';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ChefHat,
  Sparkles,
  AlertCircle,
  ShoppingBag,
  ArrowRight,
  User,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Lock
} from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const {
    cartItems,
    restaurant,
    table,
    specialInstructions,
    customerName,
    customerPhone,
    customerEmail,
    totals,
    updateQuantity,
    removeFromCart,
    clearCart,
    setSpecialInstructions,
    setCustomerName,
    setCustomerPhone,
    setCustomerEmail
  } = useCart();

  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form validation errors
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string }>({});

  if (!isOpen) return null;

  const validateInputs = (): boolean => {
    const newErrors: { name?: string; phone?: string; email?: string } = {};

    if (!customerName.trim() || customerName.trim().length < 2) {
      newErrors.name = 'Please enter your full name';
    }

    const cleanPhone = customerPhone.replace(/[^\d]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!customerEmail.trim() || !emailRegex.test(customerEmail.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!restaurant) {
      setErrorMessage('Restaurant data is missing. Please refresh.');
      return;
    }

    if (!table) {
      setErrorMessage('Please scan your table QR code before placing an order.');
      return;
    }

    if (cartItems.length === 0) {
      setErrorMessage('Your cart is empty.');
      return;
    }

    if (!validateInputs()) {
      setErrorMessage('Please provide your name, phone number, and email to proceed.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // Build order payload - order is sent straight to kitchen immediately!
      const payload = {
        restaurant_id: restaurant.id,
        table_id: table.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim().toLowerCase(),
        payment_method: 'pending' as any,
        payment_status: 'pending' as any,
        special_instructions: specialInstructions || undefined,
        items: cartItems.map(ci => ({
          menu_item_id: ci.menuItem.id,
          quantity: ci.quantity,
          special_instructions: ci.special_instructions
        }))
      };

      const placedOrder = await dbClient.placeOrder(payload);

      // Clear cart upon successful order creation
      clearCart();
      onClose();

      // Navigate to Live Order Tracking & Payment Selection Screen
      navigate(`/order/${placedOrder.id}`);
    } catch (err: any) {
      console.error('Order error:', err);
      setErrorMessage(err.message || 'Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end transition-opacity">
      <div className="w-full max-w-md bg-stone-50 h-full flex flex-col shadow-2xl animate-slideLeft">
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-white border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-stone-900 tracking-tight">Your Dining Cart</h2>
              <p className="text-xs text-stone-500">
                {table ? `Table: ${table.table_number}` : 'No table selected'} • {restaurant?.name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-16 h-16 bg-stone-200 rounded-full flex items-center justify-center mx-auto text-stone-400">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-sm font-semibold text-stone-600">Your cart is empty</p>
              <p className="text-xs text-stone-400 max-w-xs mx-auto">
                Explore the delicious menu items and tap Add to start your order.
              </p>
              <button
                onClick={onClose}
                className="mt-2 inline-flex items-center px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-xl shadow"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              {/* 1. Cart Items List */}
              <div className="bg-white rounded-2xl p-3.5 border border-stone-200 shadow-sm divide-y divide-stone-100">
                <div className="pb-2 flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>Selected Dishes ({totals.itemCount})</span>
                  <button
                    onClick={clearCart}
                    className="text-[11px] font-semibold text-stone-400 hover:text-red-600 underline"
                  >
                    Clear All
                  </button>
                </div>

                {cartItems.map(item => {
                  const discount = item.menuItem.discount_percent || 0;
                  const unitPrice = discount > 0 ? item.menuItem.price * (1 - discount / 100) : item.menuItem.price;
                  const itemTotal = unitPrice * item.quantity;

                  return (
                    <div key={item.menuItem.id} className="py-2.5 first:pt-2 last:pb-1 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-3.5 h-3.5 border-2 rounded-xs flex-shrink-0 flex items-center justify-center ${
                            item.menuItem.is_veg ? 'border-emerald-600' : 'border-red-600'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${item.menuItem.is_veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                        </span>
                        <div className="truncate">
                          <p className="text-xs font-bold text-stone-900 truncate">
                            {item.menuItem.name}
                          </p>
                          <p className="text-[10px] text-stone-400">
                            {formatINR(unitPrice)} each
                          </p>
                        </div>
                      </div>

                      {/* Quantity Controller */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="flex items-center border border-stone-200 rounded-lg bg-stone-50 overflow-hidden">
                          <button
                            onClick={() => updateQuantity(item.menuItem.id, -1)}
                            className="w-6 h-6 flex items-center justify-center text-stone-600 hover:bg-stone-200"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-stone-800">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.menuItem.id, 1)}
                            className="w-6 h-6 flex items-center justify-center text-stone-600 hover:bg-stone-200"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="w-14 text-right font-bold text-xs text-stone-900">
                          {formatINR(itemTotal)}
                        </span>

                        <button
                          onClick={() => removeFromCart(item.menuItem.id)}
                          className="text-stone-300 hover:text-red-500 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 2. MANDATORY CUSTOMER CONTACT DETAILS */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-stone-900 uppercase tracking-wide">
                        Diner Details
                      </h3>
                      <p className="text-[10px] text-stone-400">
                        Automatic bill receipt sent to your email & WhatsApp
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                    Required
                  </span>
                </div>

                <div className="space-y-2.5">
                  {/* Full Name */}
                  <div>
                    <label className="text-[11px] font-bold text-stone-700 block mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (errors.name) setErrors(prev => ({ ...prev, name: undefined }));
                        }}
                        placeholder="e.g. Rahul Sharma"
                        className={`w-full text-xs pl-8 pr-3 py-2 rounded-xl border bg-stone-50 focus:outline-none transition ${
                          errors.name
                            ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                            : 'border-stone-200 focus:border-orange-500'
                        }`}
                      />
                    </div>
                    {errors.name && <p className="text-[10px] text-red-500 mt-1">{errors.name}</p>}
                  </div>

                  {/* Phone & Email Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Mobile Number */}
                    <div>
                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                        Phone (WhatsApp) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => {
                            setCustomerPhone(e.target.value);
                            if (errors.phone) setErrors(prev => ({ ...prev, phone: undefined }));
                          }}
                          placeholder="10-digit number"
                          className={`w-full text-xs pl-8 pr-3 py-2 rounded-xl border bg-stone-50 focus:outline-none transition ${
                            errors.phone
                              ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                              : 'border-stone-200 focus:border-orange-500'
                          }`}
                        />
                      </div>
                      {errors.phone && <p className="text-[10px] text-red-500 mt-1">{errors.phone}</p>}
                    </div>

                    {/* Email Address */}
                    <div>
                      <label className="text-[11px] font-bold text-stone-700 block mb-1">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={customerEmail}
                          onChange={(e) => {
                            setCustomerEmail(e.target.value);
                            if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
                          }}
                          placeholder="e.g. rahul@gmail.com"
                          className={`w-full text-xs pl-8 pr-3 py-2 rounded-xl border bg-stone-50 focus:outline-none transition ${
                            errors.email
                              ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                              : 'border-stone-200 focus:border-orange-500'
                          }`}
                        />
                      </div>
                      {errors.email && <p className="text-[10px] text-red-500 mt-1">{errors.email}</p>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-stone-400 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Your details are securely transmitted directly to the restaurant dashboard.</span>
                </div>
              </div>

              {/* 3. Special Cooking Instructions */}
              <div className="bg-white rounded-2xl p-3.5 border border-stone-200 shadow-sm space-y-1.5">
                <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <ChefHat className="w-3.5 h-3.5 text-orange-600" />
                  <span>Cooking Instructions for Chef</span>
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="e.g. Less spicy, no onions, extra napkins, serve hot..."
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 bg-stone-50"
                />
              </div>

              {/* 4. Bill Summary */}
              <div className="bg-white rounded-2xl p-3.5 border border-stone-200 shadow-sm space-y-2 text-xs">
                <h4 className="font-bold text-stone-800 pb-1 border-b border-stone-100">Bill Summary</h4>
                
                <div className="flex justify-between text-stone-600">
                  <span>Item Subtotal ({totals.itemCount} items)</span>
                  <span className="font-medium">{formatINR(totals.subtotal)}</span>
                </div>

                {totals.discountTotal > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Discounts Saved
                    </span>
                    <span className="font-semibold">-{formatINR(totals.discountTotal)}</span>
                  </div>
                )}

                <div className="flex justify-between text-stone-600">
                  <span>GST ({restaurant?.tax_rate || 5}%)</span>
                  <span>{formatINR(totals.taxAmount)}</span>
                </div>

                {totals.serviceCharge > 0 && (
                  <div className="flex justify-between text-stone-600">
                    <span>Service Charge ({restaurant?.service_charge_rate}%)</span>
                    <span>{formatINR(totals.serviceCharge)}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-stone-200 flex justify-between items-baseline font-extrabold text-stone-900 text-sm">
                  <span>Grand Total</span>
                  <span className="text-base text-orange-600">{formatINR(totals.totalAmount)}</span>
                </div>
              </div>

              {/* Note on Post-Ordering Payment */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Instant Kitchen Prep:</strong> Your order will be sent straight to the kitchen right away so cooking starts immediately. You can select your payment method (UPI, Card, NetBanking, or Cash) on the next tracking screen anytime during your meal!
                </p>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer with Place Order button */}
        {cartItems.length > 0 && (
          <div className="p-4 bg-white border-t border-stone-200 shadow-lg space-y-2">
            {!table && (
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg text-center font-medium">
                ⚠️ Scan table QR or select a table number before placing order.
              </p>
            )}

            <button
              onClick={handlePlaceOrder}
              disabled={isSubmitting || !table}
              className={`w-full py-3.5 px-4 rounded-xl font-black text-xs sm:text-sm shadow-md flex items-center justify-between transition-all ${
                isSubmitting || !table
                  ? 'bg-stone-300 text-stone-500 cursor-not-allowed'
                  : 'bg-orange-600 hover:bg-orange-700 text-white active:scale-98 shadow-orange-500/25'
              }`}
            >
              <div className="text-left">
                <span className="block text-[10px] font-medium text-orange-100 uppercase tracking-wide">
                  {totals.itemCount} {totals.itemCount === 1 ? 'Item' : 'Items'}
                </span>
                <span>{formatINR(totals.totalAmount)}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span>{isSubmitting ? 'Sending to Kitchen...' : 'Place Order & Send to Kitchen'}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
