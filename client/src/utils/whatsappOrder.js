export const STORE_WHATSAPP_NUMBER = '919495936986';

const STOREFRONT_BASE_URL = (
  import.meta.env.VITE_STOREFRONT_URL || 'https://tshirtstore-eight.vercel.app'
).replace(/\/+$/, '');

/**
 * Formats selected cart items (or a single Buy Now item) into the RAWTHREAD
 * WhatsApp order message with a clickable product preview URL per item.
 */
export function buildWhatsAppOrderMessage(items = [], totalAmount = 0) {
  const safeItems = Array.isArray(items) ? items : [];
  const computedTotal =
    totalAmount ||
    safeItems.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
      0
    );

  const lines = safeItems.map((item, idx) => {
    const qty = Number(item.quantity || 1);
    const subtotal = Number(item.price || 0) * qty;
    const itemId = item.productId || item._id;
    const itemUrl = itemId
      ? `${STOREFRONT_BASE_URL}/product/${itemId}`
      : STOREFRONT_BASE_URL;

    return [
      `${idx + 1}. ${item.title}`,
      `   • Size: ${item.size} | Qty: ${qty} | Price: ₹${subtotal.toLocaleString('en-IN')}`,
      `   • View Item:`,
      itemUrl,
    ].join('\n');
  });

  return [
    "Hi RAWTHREAD! I'd like to place an order:",
    '',
    lines.join('\n\n'),
    '',
    `*Total Amount:* ₹${Number(computedTotal).toLocaleString('en-IN')}`,
    '',
    'Please let me know the next steps to share my delivery address and complete the order.',
  ].join('\n');
}

export function getWhatsAppOrderUrl(items = [], totalAmount = 0) {
  const message = buildWhatsAppOrderMessage(items, totalAmount);
  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function openWhatsAppOrder(items = [], totalAmount = 0) {
  if (!Array.isArray(items) || items.length === 0) return;
  const url = getWhatsAppOrderUrl(items, totalAmount);
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    window.location.href = url;
  }
}
