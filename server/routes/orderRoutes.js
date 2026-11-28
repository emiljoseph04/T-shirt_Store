import express from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { protectAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

const PAYMENT_STATUSES = ['Pending Verification', 'Verified', 'Failed'];
const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

// POST /api/orders (Public Guest Checkout)
router.post('/', async (req, res) => {
  const deductedItems = [];

  try {
    const { customerName, phone, shippingAddress, items, upiTransactionId } = req.body;

    if (!customerName?.trim() || !phone?.trim()) {
      return res.status(400).json({ message: 'Customer name and phone number are required' });
    }

    if (
      !shippingAddress ||
      !shippingAddress.street?.trim() ||
      !shippingAddress.city?.trim() ||
      !shippingAddress.state?.trim() ||
      !shippingAddress.pincode?.trim()
    ) {
      return res.status(400).json({ message: 'Complete shipping address is required' });
    }

    if (!upiTransactionId?.trim() || upiTransactionId.trim().length < 8) {
      return res.status(400).json({ message: 'A valid UPI Transaction ID (UTR) is required' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart cannot be empty' });
    }

    // Aggregate duplicate product+size rows if any
    const aggregatedMap = new Map();
    for (const rawItem of items) {
      const { productId, size, quantity } = rawItem || {};
      const qty = Math.floor(Number(quantity));
      if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({ message: 'Invalid product ID in order items' });
      }
      if (!['S', 'M', 'L', 'XL'].includes(size)) {
        return res.status(400).json({ message: `Invalid size: ${size}` });
      }
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: 'Quantity must be at least 1' });
      }
      const key = `${productId}_${size}`;
      const existing = aggregatedMap.get(key);
      if (existing) {
        existing.quantity += qty;
      } else {
        aggregatedMap.set(key, { productId, size, quantity: qty });
      }
    }

    const validatedItems = [];
    let totalAmount = 0;

    for (const item of aggregatedMap.values()) {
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
        // Rollback any earlier deductions
        await rollbackStock(deductedItems);
        const existingProduct = await Product.findById(item.productId).lean();
        if (!existingProduct) {
          return res.status(404).json({ message: 'One of the products is no longer available' });
        }
        const variant = existingProduct.variants.find((v) => v.size === item.size);
        const available = variant ? variant.stock : 0;
        return res.status(400).json({
          message: `Insufficient stock for "${existingProduct.title}" (Size ${item.size}). Available: ${available}`,
        });
      }

      deductedItems.push({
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

    const order = await Order.create({
      customerName: customerName.trim(),
      phone: phone.trim(),
      shippingAddress: {
        street: shippingAddress.street.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        pincode: shippingAddress.pincode.trim(),
      },
      items: validatedItems,
      totalAmount,
      upiTransactionId: upiTransactionId.trim(),
    });

    res.status(201).json(order);
  } catch (error) {
    await rollbackStock(deductedItems);
    console.error('Create order error:', error);
    res.status(500).json({ message: error.message || 'Failed to place order' });
  }
});

async function rollbackStock(deductedItems) {
  for (const item of deductedItems) {
    try {
      await Product.updateOne(
        { _id: item.productId, 'variants.size': item.size },
        { $inc: { 'variants.$.stock': item.quantity } }
      );
    } catch (rollbackErr) {
      console.error('Stock rollback error:', rollbackErr);
    }
  }
}

// POST /api/orders/track (Public Guest Order Tracking)
router.post('/track', async (req, res) => {
  try {
    const { orderId, phone } = req.body || {};

    if (!orderId?.trim() || !phone?.trim()) {
      return res.status(400).json({ message: 'Order ID and Phone Number are required' });
    }

    const escapedOrderId = orderId.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const order = await Order.findOne({
      orderId: { $regex: `^${escapedOrderId}$`, $options: 'i' },
    }).lean();

    if (!order) {
      return res.status(404).json({ message: 'No order found with this Order ID and Phone Number' });
    }

    const inputPhone = phone.trim();
    const storedPhone = (order.phone || '').trim();
    const inputDigits = inputPhone.replace(/\D/g, '').slice(-10);
    const storedDigits = storedPhone.replace(/\D/g, '').slice(-10);

    const phoneMatches =
      inputPhone === storedPhone ||
      (inputDigits.length >= 10 && inputDigits === storedDigits);

    if (!phoneMatches) {
      return res.status(404).json({ message: 'No order found with this Order ID and Phone Number' });
    }

    res.json({
      orderId: order.orderId,
      createdAt: order.createdAt,
      items: order.items,
      totalAmount: order.totalAmount,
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
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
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

    const { paymentStatus, orderStatus, trackingNote } = req.body;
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
      order.orderStatus = orderStatus;
    }

    if (trackingNote !== undefined) {
      order.trackingNote = String(trackingNote).trim();
    }

    const updated = await order.save();
    res.json(updated);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Failed to update order status' });
  }
});

export default router;
