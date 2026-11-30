import api from '../api/axios';

export const STORE_WHATSAPP_NUMBER = '919745617821';

const STOREFRONT_BASE_URL = (
  import.meta.env.VITE_STOREFRONT_URL || 'https://tshirtstore-eight.vercel.app'
).replace(/\/+$/, '');

/**
 * Formats selected cart items (or a single Buy Now item) into the RAWTHREAD
 * WhatsApp order message with an Order Ref ID and a clickable product preview URL per item.
 */
export function buildWhatsAppOrderMessage(items = [], totalAmount = 0, orderId = '') {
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

  const cleanRef = orderId ? String(orderId).trim().replace(/^#/, '') : '';
  const greeting = cleanRef
    ? `Hi RAWTHREAD! I'd like to place an order (Order Ref: #${cleanRef}):`
    : "Hi RAWTHREAD! I'd like to place an order:";

  return [
    greeting,
    '',
    lines.join('\n\n'),
    '',
    `*Total Amount:* ₹${Number(computedTotal).toLocaleString('en-IN')}`,
    '',
    'Please let me know the next steps to share my delivery address and complete the order.',
  ].join('\n');
}

export function getWhatsAppOrderUrl(items = [], totalAmount = 0, orderId = '') {
  const message = buildWhatsAppOrderMessage(items, totalAmount, orderId);
  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Logs a `Pending WhatsApp` inquiry order in MongoDB (without deducting stock)
 * to generate a trackable Order Ref (#RT-xxxx), then opens WhatsApp chat with
 * the pre-filled inquiry message.
 */
export async function createAndOpenWhatsAppOrder(items = [], totalAmount = 0) {
  if (!Array.isArray(items) || items.length === 0) return null;

  const isMobile =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(max-width: 768px)').matches;

  // Pre-open a blank window synchronously on desktop so async await never trips popup blockers
  const waTab = !isMobile ? window.open('about:blank', '_blank') : null;

  let orderId = '';
  let loggedTotal = totalAmount;

  try {
    const payloadItems = items.map((item) => ({
      productId: item.productId || item._id,
      size: item.size,
      quantity: Number(item.quantity || 1),
    }));

    const { data } = await api.post(
      '/orders/whatsapp',
      { items: payloadItems },
      { timeout: 6000 }
    );
    orderId = data?.orderId || '';
    if (data?.totalAmount) {
      loggedTotal = data.totalAmount;
    }
  } catch (err) {
    if (err?.response?.status === 400 || err?.response?.status === 404) {
      if (waTab && !waTab.closed) waTab.close();
      throw err;
    }
    // On transient network/cold-start failure, still let the customer reach WhatsApp
  }

  const url = getWhatsAppOrderUrl(items, loggedTotal, orderId);

  if (waTab && !waTab.closed) {
    waTab.opener = null;
    waTab.location.href = url;
  } else {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.href = url;
    }
  }

  return { orderId };
}

export const openWhatsAppOrder = createAndOpenWhatsAppOrder;
