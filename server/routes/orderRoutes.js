import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Order from '../models/Order.js';
import Product, { variantsToSizesObject } from '../models/Product.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { invalidateProductsMemoryCache } from '../utils/productMemoryCache.js';

const router = express.Router();

const PAYMENT_STATUSES = ['Pending Verification', 'Verified', 'Failed'];
const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many tracking requests. Please try again shortly.' },
});

const whatsappInquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many inquiry attempts. Please wait a moment and try again.' },
});

const normalizeSizeLabel = (size) =>
  String(size || '')
    .trim()
    .toUpperCase()
    .replace(/[.$]/g, '');

function aggregateOrderItems(items = []) {
  const aggregatedMap = new Map();
  for (const rawItem of items) {
    const productId = rawItem?.productId;
    const size = normalizeSizeLabel(rawItem?.size);
    const qty = Math.floor(Number(rawItem?.quantity));
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      throw new Error('Invalid product ID in order items');
    }
    if (!size) {
      throw new Error('Invalid size in order items');
    }
    if (!Number.isInteger(qty) || qty < 1) {
      throw new Error('Quantity must be at least 1');
    }
    const key = `${productId}_${size}`;
    const existing = aggregatedMap.get(key);
    if (existing) {
      existing.quantity += qty;
    } else {
      aggregatedMap.set(key, { productId: String(productId), size, quantity: qty });
    }
  }
  return Array.from(aggregatedMap.values());
}

async function syncProductSizesField(productId, variants) {
  try {
    await Product.updateOne(
      { _id: productId },
      { $set: { sizes: variantsToSizesObject(variants) } }
    );
  } catch (err) {
    console.error('Sync product sizes error:', err);
  }
}

async function restoreStockForItems(items = []) {
  const aggregated = new Map();
  for (const item of items) {
    const productId = item?.productId ? String(item.productId) : '';
    const size = normalizeSizeLabel(item?.size);
    const quantity = Math.floor(Number(item?.quantity) || 0);
    if (!productId || !size || quantity < 1) continue;
    const key = `${productId}_${size}`;
    const existing = aggregated.get(key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      aggregated.set(key, { productId, size, quantity });
    }
  }

  for (const item of aggregated.values()) {
    try {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, 'variants.size': item.size },
        { $inc: { 'variants.$.stock': item.quantity } },
        { new: true }
      );
      if (updated) {
        await syncProductSizesField(updated._id, updated.variants);
      }
    } catch (rollbackErr) {
      console.error('Stock restore error:', rollbackErr);
    }
  }
}

async function deductStockForItems(items = []) {
  const aggregated = aggregateOrderItems(items);
  const deducted = [];
  const validatedItems = [];
  let totalAmount = 0;

  for (const item of aggregated) {
    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: item.productId,
        variants: {
          $elemMatch: {
            size: item.size,
            stock: { $gte: item.quantity },
          },
        },
      },
      {
        $inc: { 'variants.$.stock': -item.quantity },
      },
      { new: true }
    );

    if (!updatedProduct) {
      await restoreStockForItems(deducted);
      const existingProduct = await Product.findById(item.productId).lean();
      if (!existingProduct) {
        const err = new Error('One of the ordered products is no longer available');
        err.statusCode = 404;
        throw err;
      }
      const variant = (existingProduct.variants || []).find(
        (v) => normalizeSizeLabel(v.size) === item.size
      );
      const available = variant ? variant.stock : 0;
      const err = new Error(
        `Insufficient stock for "${existingProduct.title}" (Size ${item.size}). Available: ${available}`
      );
      err.statusCode = 400;
      throw err;
    }

    await syncProductSizesField(updatedProduct._id, updatedProduct.variants);

    deducted.push({
      productId: item.productId,
      size: item.size,
      quantity: item.quantity,
    });

    const linePrice = updatedProduct.price;
    totalAmount += linePrice * item.quantity;

    validatedItems.push({
      productId: updatedProduct._id,
      title: updatedProduct.title,
      size: item.size,
      price: linePrice,
      quantity: item.quantity,
      image: updatedProduct.images?.[0] || '',
    });
  }

  return { deducted, validatedItems, totalAmount };
}

function resolveEffectiveStatus(order) {
  if (order.status) return order.status;
  if (order.orderStatus === 'Cancelled') return 'Cancelled';
  if (
    order.paymentStatus === 'Verified' ||
    order.orderStatus === 'Shipped' ||
    order.orderStatus === 'Delivered'
  ) {
    return 'Confirmed';
  }
  return 'Confirmed';
}

// POST /api/orders/whatsapp (Public inquiry log — validates stock without locking/deducting inventory)
router.post('/whatsapp', whatsappInquiryLimiter, async (req, res) => {
  try {
    const { items, customerName, phone } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart cannot be empty' });
    }

    let aggregated;
    try {
      aggregated = aggregateOrderItems(items);
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    const validatedItems = [];
    let totalAmount = 0;

    for (const item of aggregated) {
      const product = await Product.findById(item.productId).lean();
      if (!product) {
        return res.status(404).json({ message: 'Selected product was not found' });
      }
      const variant = (product.variants || []).find(
        (v) => normalizeSizeLabel(v.size) === item.size
      );
      const available = variant ? Math.max(0, Number(variant.stock) || 0) : 0;
      if (available < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.title}" (Size ${item.size}). Available: ${available}`,
        });
      }

      totalAmount += product.price * item.quantity;
      validatedItems.push({
        productId: product._id,
        title: product.title,
        size: item.size,
        price: product.price,
        quantity: item.quantity,
        image: product.images?.[0] || '',
      });
    }

    const order = await Order.create({
      customerName: customerName?.trim() || 'WhatsApp Customer',
      phone: phone?.trim() || 'Via WhatsApp',
      items: validatedItems,
      totalAmount,
      channel: 'WhatsApp',
      status: 'Pending WhatsApp',
      stockDeducted: false,
      paymentStatus: 'Pending Verification',
      orderStatus: 'Processing',
    });

    res.status(201).json({
      _id: order._id,
      orderId: order.orderId,
      status: order.status,
      totalAmount: order.totalAmount,
      items: order.items,
      createdAt: order.createdAt,
    });
  } catch (error) {
    console.error('WhatsApp inquiry order error:', error);
    res.status(500).json({ message: 'Failed to create WhatsApp order reference' });
  }
});

// POST /api/orders (Admin only — manual confirmed order creation)
router.post('/', protectAdmin, async (req, res) => {
  let deductedItems = [];

  try {
    const { customerName, phone, shippingAddress, items, upiTransactionId } = req.body;

    if (!customerName?.trim() || !phone?.trim()) {
      return res.status(400).json({ message: 'Customer name and phone number are required' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart cannot be empty' });
    }

    let result;
    try {
      result = await deductStockForItems(items);
      deductedItems = result.deducted;
    } catch (err) {
      return res.status(err.statusCode || 400).json({ message: err.message });
    }

    const order = await Order.create({
      customerName: customerName.trim(),
      phone: phone.trim(),
      shippingAddress: shippingAddress
        ? {
            street: shippingAddress.street?.trim() || '',
            city: shippingAddress.city?.trim() || '',
            state: shippingAddress.state?.trim() || '',
            pincode: shippingAddress.pincode?.trim() || '',
          }
        : {},
      items: result.validatedItems,
      totalAmount: result.totalAmount,
      channel: 'Direct',
      status: 'Confirmed',
      stockDeducted: true,
      upiTransactionId: upiTransactionId?.trim() || '',
      paymentStatus: 'Verified',
      orderStatus: 'Processing',
    });

    invalidateProductsMemoryCache();
    res.status(201).json(order);
  } catch (error) {
    await restoreStockForItems(deductedItems);
    console.error('Create order error:', error);
    res.status(500).json({ message: error.message || 'Failed to place order' });
  }
});

// POST /api/orders/:id/confirm (Admin only — deducts stock & marks Confirmed)
router.post('/:id/confirm', protectAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const currentStatus = resolveEffectiveStatus(order);
    if (currentStatus === 'Confirmed' && order.stockDeducted) {
      return res.status(400).json({ message: 'Order is already confirmed' });
    }
    if (currentStatus === 'Cancelled') {
      return res.status(400).json({ message: 'Cancelled orders cannot be confirmed' });
    }

    if (!order.stockDeducted) {
      try {
        await deductStockForItems(order.items);
      } catch (err) {
        return res.status(err.statusCode || 400).json({ message: err.message });
      }
    }

    order.status = 'Confirmed';
    order.stockDeducted = true;
    order.paymentStatus = 'Verified';
    if (order.orderStatus === 'Cancelled') {
      order.orderStatus = 'Processing';
    }

    const updated = await order.save();
    invalidateProductsMemoryCache();
    res.json(updated);
  } catch (error) {
    console.error('Confirm order error:', error);
    res.status(500).json({ message: 'Failed to confirm order' });
  }
});

// POST /api/orders/:id/cancel (Admin only — restores stock only if previously Confirmed)
router.post('/:id/cancel', protectAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (resolveEffectiveStatus(order) === 'Cancelled') {
      return res.status(400).json({ message: 'Order is already cancelled' });
    }

    if (order.stockDeducted) {
      await restoreStockForItems(order.items);
      order.stockDeducted = false;
      invalidateProductsMemoryCache();
    }

    order.status = 'Cancelled';
    order.orderStatus = 'Cancelled';

    const updated = await order.save();
    invalidateProductsMemoryCache();
    res.json(updated);
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ message: 'Failed to cancel order' });
  }
});

// POST /api/orders/track (Public Guest Order Tracking, rate-limited)
router.post('/track', trackLimiter, async (req, res) => {
  try {
    const { orderId, phone } = req.body || {};

    if (!orderId?.trim()) {
      return res.status(400).json({ message: 'Order ID is required' });
    }

    const cleanOrderId = orderId.trim().replace(/^#/, '');
    const escapedOrderId = cleanOrderId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const order = await Order.findOne({
      orderId: { $regex: `^${escapedOrderId}$`, $options: 'i' },
    }).lean();

    if (!order) {
      return res.status(404).json({ message: 'No order found with this Order ID' });
    }

    const storedPhone = (order.phone || '').trim();
    const isWhatsAppPlaceholder = !storedPhone || storedPhone === 'Via WhatsApp';

    if (!isWhatsAppPlaceholder) {
      const inputPhone = (phone || '').trim();
      if (!inputPhone) {
        return res.status(400).json({ message: 'Phone Number is required for this Order ID' });
      }
      const inputDigits = inputPhone.replace(/\D/g, '').slice(-10);
      const storedDigits = storedPhone.replace(/\D/g, '').slice(-10);

      const phoneMatches =
        inputPhone === storedPhone ||
        (inputDigits.length >= 10 && inputDigits === storedDigits);

      if (!phoneMatches) {
        return res
          .status(404)
          .json({ message: 'No order found with this Order ID and Phone Number' });
      }
    }

    res.json({
      orderId: order.orderId,
      createdAt: order.createdAt,
      items: order.items,
      totalAmount: order.totalAmount,
      status: resolveEffectiveStatus(order),
      upiTransactionId: order.upiTransactionId,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      trackingNote: order.trackingNote || '',
    });
  } catch (error) {
    console.error('Track order error:', error);
    res.status(500).json({ message: 'Failed to track order' });
  }
});

// GET /api/orders (Admin only)
router.get('/', protectAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    res.json(
      orders.map((order) => ({
        ...order,
        status: resolveEffectiveStatus(order),
      }))
    );
  } catch (error) {
    console.error('Fetch orders error:', error);
    res.status(500).json({ message: 'Failed to load orders' });
  }
});

// PUT /api/orders/:id/status (Admin only)
router.put('/:id/status', protectAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const { paymentStatus, orderStatus, trackingNote, customerName, phone } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (paymentStatus !== undefined) {
      if (!PAYMENT_STATUSES.includes(paymentStatus)) {
        return res.status(400).json({ message: 'Invalid paymentStatus' });
      }
      order.paymentStatus = paymentStatus;
    }

    if (orderStatus !== undefined) {
      if (!ORDER_STATUSES.includes(orderStatus)) {
        return res.status(400).json({ message: 'Invalid orderStatus' });
      }
      if (orderStatus === 'Cancelled') {
        if (order.stockDeducted) {
          await restoreStockForItems(order.items);
          order.stockDeducted = false;
          invalidateProductsMemoryCache();
        }
        order.status = 'Cancelled';
      }
      order.orderStatus = orderStatus;
    }

    if (trackingNote !== undefined) {
      order.trackingNote = String(trackingNote).trim();
    }

    if (customerName !== undefined && String(customerName).trim()) {
      order.customerName = String(customerName).trim();
    }

    if (phone !== undefined && String(phone).trim()) {
      order.phone = String(phone).trim();
    }

    const updated = await order.save();
    invalidateProductsMemoryCache();
    res.json(updated);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Failed to update order status' });
  }
});

export default router;
