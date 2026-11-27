import { CartItem } from '../types';
export declare function formatINR(amount: number): string;
export interface CartCalculationResult {
    subtotal: number;
    itemCount: number;
    discountTotal: number;
    taxAmount: number;
    serviceCharge: number;
    totalAmount: number;
}
export declare function calculateCartTotals(cartItems: CartItem[], taxRatePercent?: number, serviceChargePercent?: number): CartCalculationResult;
//# sourceMappingURL=pricing.d.ts.map