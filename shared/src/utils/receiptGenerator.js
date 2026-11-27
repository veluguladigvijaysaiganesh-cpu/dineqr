// ==============================================================================
// DINEQR - RECEIPT & INVOICE GENERATOR UTILITIES
// Generates formatted WhatsApp receipts, Email HTML templates, and Printable Bills
// ==============================================================================
import { formatINR } from './pricing';
export function formatPaymentMethodLabel(method) {
    switch (method) {
        case 'upi':
            return 'UPI (GPay / PhonePe / Paytm)';
        case 'card':
            return 'Credit / Debit Card';
        case 'netbanking':
            return 'Net Banking';
        case 'cash':
            return 'Pay at Counter / Cash';
        default:
            return 'Cash at Counter';
    }
}
/**
 * Generates an official, beautifully styled WhatsApp text receipt
 */
export function generateWhatsAppReceiptText(order, baseUrl = '') {
    const restName = order.restaurant?.name || 'Restaurant';
    const tableNum = order.table?.table_number || 'Dine-In';
    const orderTime = new Date(order.placed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const orderDate = new Date(order.placed_at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
    let text = `🍽️ *${restName.toUpperCase()}*\n`;
    text += `🧾 *TAX INVOICE & ORDER RECEIPT*\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `📋 *Order ID:* #${order.order_number}\n`;
    text += `📍 *Table:* ${tableNum}\n`;
    text += `📅 *Date & Time:* ${orderDate}, ${orderTime}\n`;
    if (order.customer_name) {
        text += `👤 *Customer:* ${order.customer_name}\n`;
    }
    if (order.customer_phone) {
        text += `📞 *Phone:* ${order.customer_phone}\n`;
    }
    const payLabel = formatPaymentMethodLabel(order.payment_method);
    const payStatus = order.payment_status === 'paid' ? 'PAID ✅' : 'PENDING AT COUNTER ⏳';
    text += `💳 *Payment:* ${payLabel} [${payStatus}]\n`;
    if (order.payment_transaction_id) {
        text += `🔖 *Txn ID:* ${order.payment_transaction_id}\n`;
    }
    text += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `🍲 *ORDERED DISHES:*\n`;
    order.items?.forEach((item, idx) => {
        const vegBadge = item.is_veg ? '🟢' : '🔴';
        text += `${idx + 1}. ${vegBadge} ${item.item_name} × ${item.quantity} = ${formatINR(item.subtotal)}\n`;
        if (item.special_instructions) {
            text += `   ↳ _Note: ${item.special_instructions}_\n`;
        }
    });
    text += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `• Subtotal: ${formatINR(order.subtotal)}\n`;
    text += `• GST (5%): ${formatINR(order.tax_amount)}\n`;
    if (order.service_charge > 0) {
        text += `• Service Charge: ${formatINR(order.service_charge)}\n`;
    }
    text += `💰 *TOTAL AMOUNT: ${formatINR(order.total_amount)}*\n`;
    text += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    text += `⏱️ *Est. Prep Time:* ~${order.estimated_prep_time_minutes} Mins\n`;
    const trackingLink = baseUrl ? `${baseUrl}/order/${order.id}` : `http://localhost:5173/order/${order.id}`;
    text += `\n🔴 *Track Order Status in Real-Time:*\n${trackingLink}\n`;
    text += `\n✨ Thank you for dining with us! Have a wonderful meal! ✨`;
    return text;
}
/**
 * Generates an official WhatsApp API universal link (https://api.whatsapp.com/send?...)
 */
export function getWhatsAppShareUrl(phone, order, baseUrl) {
    const message = generateWhatsAppReceiptText(order, baseUrl);
    const encodedText = encodeURIComponent(message);
    if (phone) {
        // Clean phone number (remove spaces, hyphens, ensure country code)
        let clean = phone.replace(/[^\d+]/g, '');
        if (!clean.startsWith('+') && clean.length === 10) {
            clean = '91' + clean; // Default India prefix
        }
        else if (clean.startsWith('+')) {
            clean = clean.replace('+', '');
        }
        return `https://api.whatsapp.com/send?phone=${clean}&text=${encodedText}`;
    }
    return `https://api.whatsapp.com/send?text=${encodedText}`;
}
/**
 * Generates printable thermal / tax invoice HTML for the customer
 */
export function generateHtmlInvoice(order) {
    const rest = order.restaurant;
    const payLabel = formatPaymentMethodLabel(order.payment_method);
    const payStatus = order.payment_status === 'paid' ? 'PAID' : 'PENDING';
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt #${order.order_number}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 20px; color: #1c1917; background: #fff; }
    .bill-container { max-width: 400px; margin: 0 auto; border: 1px dashed #d6d3d1; padding: 24px; border-radius: 12px; }
    .header { text-align: center; margin-bottom: 16px; border-bottom: 2px dashed #e7e5e4; padding-bottom: 16px; }
    .header h1 { margin: 0 0 4px 0; font-size: 20px; font-weight: 900; }
    .header p { margin: 2px 0; font-size: 11px; color: #78716c; }
    .meta-row { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; }
    .divider { border-bottom: 1px dashed #e7e5e4; margin: 12px 0; }
    .items-table { width: 100%; border-collapse: collapse; font-size: 12px; margin: 12px 0; }
    .items-table th { text-align: left; padding: 6px 0; border-bottom: 1px solid #1c1917; font-size: 11px; text-transform: uppercase; }
    .items-table td { padding: 6px 0; border-bottom: 1px solid #f5f5f4; }
    .text-right { text-align: right; }
    .totals { font-size: 12px; margin-top: 12px; }
    .totals .row { display: flex; justify-content: space-between; margin-bottom: 4px; color: #57534e; }
    .totals .grand-total { font-size: 15px; font-weight: 900; color: #ea580c; border-top: 2px solid #1c1917; padding-top: 6px; margin-top: 8px; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #fef08a; color: #854d0e; }
    .badge-paid { background: #dcfce7; color: #166534; }
    .footer { text-align: center; margin-top: 20px; font-size: 11px; color: #a8a29e; border-top: 1px dashed #e7e5e4; padding-top: 12px; }
    @media print {
      body { padding: 0; }
      .bill-container { border: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="bill-container">
    <div class="header">
      <h1>${rest?.name || 'Restaurant Tax Invoice'}</h1>
      <p>${rest?.tagline || 'Fresh Flavors Crafted Daily'}</p>
      <p>${rest?.address || ''}</p>
      <p>Tel: ${rest?.phone || ''} | GSTIN: 27AABCR1234F1Z9</p>
    </div>

    <div class="meta-row">
      <span><strong>Order ID:</strong> #${order.order_number}</span>
      <span><strong>Table:</strong> ${order.table?.table_number || 'Dine-In'}</span>
    </div>
    <div class="meta-row">
      <span><strong>Customer:</strong> ${order.customer_name || 'Guest'}</span>
      <span><strong>Phone:</strong> ${order.customer_phone || '-'}</span>
    </div>
    <div class="meta-row">
      <span><strong>Email:</strong> ${order.customer_email || '-'}</span>
      <span><strong>Time:</strong> ${new Date(order.placed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
    </div>
    <div class="meta-row">
      <span><strong>Payment:</strong> ${payLabel}</span>
      <span class="badge ${order.payment_status === 'paid' ? 'badge-paid' : ''}">${payStatus}</span>
    </div>

    <div class="divider"></div>

    <table class="items-table">
      <thead>
        <tr>
          <th>Item</th>
          <th class="text-right">Qty</th>
          <th class="text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${(order.items || []).map(item => `
          <tr>
            <td>
              <div><strong>${item.item_name}</strong></div>
              ${item.special_instructions ? `<small style="color: #ea580c;">↳ ${item.special_instructions}</small>` : ''}
            </td>
            <td class="text-right">${item.quantity}</td>
            <td class="text-right">${formatINR(item.subtotal)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals">
      <div class="row">
        <span>Item Subtotal</span>
        <span>${formatINR(order.subtotal)}</span>
      </div>
      <div class="row">
        <span>GST (5%)</span>
        <span>${formatINR(order.tax_amount)}</span>
      </div>
      ${order.service_charge > 0 ? `
      <div class="row">
        <span>Service Charge</span>
        <span>${formatINR(order.service_charge)}</span>
      </div>` : ''}
      <div class="row grand-total">
        <span>Grand Total</span>
        <span>${formatINR(order.total_amount)}</span>
      </div>
    </div>

    <div class="footer">
      <p>Thank you for your visit!</p>
      <p>Estimated preparation time: ~${order.estimated_prep_time_minutes} minutes</p>
      <p>This is a computer-generated tax invoice.</p>
    </div>
  </div>
</body>
</html>
  `;
}
//# sourceMappingURL=receiptGenerator.js.map