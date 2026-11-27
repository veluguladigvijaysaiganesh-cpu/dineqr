// ==============================================================================
// PRICING AND FINANCIAL CALCULATIONS
// Indian Rupee (₹) formatting and tax calculation utilities
// ==============================================================================

import { CartItem } from '../types';

export function formatINR(amount: number): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 2
  }).format(rounded);
}

export interface CartCalculationResult {
  subtotal: number;
  itemCount: number;
  discountTotal: number;
  taxAmount: number;
  serviceCharge: number;
  totalAmount: number;
}

export function calculateCartTotals(
  cartItems: CartItem[],
  taxRatePercent: number = 5.0,
  serviceChargePercent: number = 0.0
): CartCalculationResult {
  let subtotal = 0;
  let itemCount = 0;
  let discountTotal = 0;

  for (const item of cartItems) {
    const rawPrice = item.menuItem.price;
    const discount = item.menuItem.discount_percent || 0;
    const finalPrice = discount > 0 ? rawPrice * (1 - discount / 100) : rawPrice;
    
    subtotal += finalPrice * item.quantity;
    discountTotal += (rawPrice - finalPrice) * item.quantity;
    itemCount += item.quantity;
  }

  // Round subtotal to 2 decimals
  subtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
  discountTotal = Math.round((discountTotal + Number.EPSILON) * 100) / 100;

  const taxAmount = Math.round((subtotal * (taxRatePercent / 100) + Number.EPSILON) * 100) / 100;
  const serviceCharge = Math.round((subtotal * (serviceChargePercent / 100) + Number.EPSILON) * 100) / 100;
  const totalAmount = Math.round((subtotal + taxAmount + serviceCharge + Number.EPSILON) * 100) / 100;

  return {
    subtotal,
    itemCount,
    discountTotal,
    taxAmount,
    serviceCharge,
    totalAmount
  };
}

