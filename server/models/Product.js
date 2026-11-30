import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 24,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
);

export function variantsToSizesObject(variants = []) {
  const sizes = {};
  for (const v of variants) {
    if (!v || !v.size) continue;
    const label = String(v.size).trim().toUpperCase();
    if (!label || label.includes('.') || label.includes('$')) continue;
    sizes[label] = Math.max(0, Math.floor(Number(v.stock) || 0));
  }
  return sizes;
}

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [1, 'Price must be greater than 0'],
    },
    category: {
      type: String,
      default: 'T-Shirt',
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    variants: {
      type: [variantSchema],
      default: [
        { size: 'S', stock: 0 },
        { size: 'M', stock: 0 },
        { size: 'L', stock: 0 },
        { size: 'XL', stock: 0 },
      ],
    },
    sizes: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ S: 0, M: 0, L: 0, XL: 0 }),
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre('save', function syncSizesAndVariants(next) {
  if (Array.isArray(this.variants) && this.variants.length > 0) {
    this.sizes = variantsToSizesObject(this.variants);
  } else if (this.sizes && typeof this.sizes === 'object') {
    this.variants = Object.entries(this.sizes).map(([size, stock]) => ({
      size: String(size).trim().toUpperCase(),
      stock: Math.max(0, Math.floor(Number(stock) || 0)),
    }));
  }
  next();
});

const Product = mongoose.model('Product', productSchema);

export default Product;
