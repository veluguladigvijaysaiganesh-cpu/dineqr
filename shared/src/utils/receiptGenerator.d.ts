import { Order } from '../types';
export declare function formatPaymentMethodLabel(method?: string): string;
/**
 * Generates an official, beautifully styled WhatsApp text receipt
 */
export declare function generateWhatsAppReceiptText(order: Order, baseUrl?: string): string;
/**
 * Generates an official WhatsApp API universal link (https://api.whatsapp.com/send?...)
 */
export declare function getWhatsAppShareUrl(phone: string | undefined, order: Order, baseUrl?: string): string;
/**
 * Generates printable thermal / tax invoice HTML for the customer
 */
export declare function generateHtmlInvoice(order: Order): string;
//# sourceMappingURL=receiptGenerator.d.ts.map