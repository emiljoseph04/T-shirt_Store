import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
});

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    size: {
      type: String,
      required: true,
      enum: ['S', 'M', 'L', 'XL'],
    },
    price: {
      type: Number,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    image: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      required: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    upiTransactionId: {
      type: String,
      required: [true, 'UPI Transaction ID (UTR) is required'],
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending Verification', 'Verified', 'Failed'],
      default: 'Pending Verification',
    },
    orderStatus: {
      type: String,
      enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Processing',
    },
    trackingNote: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.pre('validate', async function (next) {
  if (this.isNew && !this.orderId) {
    try {
      let counter = await Counter.findByIdAndUpdate(
        'orderId',
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );

      if (counter.seq <= 1000) {
        const latestOrder = await mongoose
          .model('Order')
          .findOne({ orderId: /^TS-\d+$/ })
          .sort({ createdAt: -1 })
          .lean();

        let nextSeq = 1001;
        if (latestOrder?.orderId) {
          const parsed = parseInt(latestOrder.orderId.replace('TS-', ''), 10);
          if (!Number.isNaN(parsed) && parsed >= nextSeq) {
            nextSeq = parsed + 1;
          }
        }
        counter = await Counter.findByIdAndUpdate(
          'orderId',
          { $set: { seq: nextSeq } },
          { new: true }
        );
      }

      this.orderId = `TS-${counter.seq}`;
    } catch (err) {
      return next(err);
    }
  }
  next();
});

const Order = mongoose.model('Order', orderSchema);

export default Order;
