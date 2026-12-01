import express from 'express';
import mongoose from 'mongoose';
import Product, { variantsToSizesObject } from '../models/Product.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import {
  getProductsMemoryCache,
  invalidateProductsMemoryCache,
  setProductsMemoryCache,
} from '../utils/productMemoryCache.js';

const router = express.Router();

const sanitizeSizeLabel = (raw) => {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[.$]/g, '');
  return cleaned.slice(0, 24);
};

const normalizeSizeEntries = (rawVariants, rawSizes) => {
  let entries = [];

  if (rawSizes !== undefined && rawSizes !== null && rawSizes !== '') {
    let parsedSizes = rawSizes;
    if (typeof rawSizes === 'string') {
      parsedSizes = JSON.parse(rawSizes);
    }
    if (parsedSizes && typeof parsedSizes === 'object' && !Array.isArray(parsedSizes)) {
      entries = Object.entries(parsedSizes).map(([size, stock]) => ({ size, stock }));
    }
  }

  if (entries.length === 0 && rawVariants !== undefined && rawVariants !== null && rawVariants !== '') {
    let parsedVariants = rawVariants;
    if (typeof rawVariants === 'string') {
      parsedVariants = JSON.parse(rawVariants);
    }
    if (Array.isArray(parsedVariants)) {
      entries = parsedVariants;
    }
  }

  const normalizedMap = new Map();
  for (const entry of entries) {
    if (!entry) continue;
    const size = sanitizeSizeLabel(entry.size);
    if (!size) continue;
    const stockNum = Math.max(0, Math.floor(Number(entry.stock) || 0));
    normalizedMap.set(size, stockNum);
  }

  const variants = Array.from(normalizedMap.entries()).map(([size, stock]) => ({
    size,
    stock,
  }));

  if (variants.length === 0) {
    throw new Error('At least one size variant is required');
  }

  return {
    variants,
    sizes: variantsToSizesObject(variants),
  };
};

const formatProductResponse = (doc) => {
  if (!doc) return doc;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  let variants = Array.isArray(plain.variants) ? plain.variants : [];
  if (variants.length === 0 && plain.sizes && typeof plain.sizes === 'object') {
    variants = Object.entries(plain.sizes).map(([size, stock]) => ({
      size: sanitizeSizeLabel(size),
      stock: Math.max(0, Math.floor(Number(stock) || 0)),
    }));
  }
  return {
    ...plain,
    variants,
    sizes: variantsToSizesObject(variants),
  };
};

const CLOUDINARY_URL_RE = /^https:\/\/res\.cloudinary\.com\//i;

const parseExistingImages = (rawExistingImages, fallbackImages) => {
  if (rawExistingImages === undefined) {
    return Array.isArray(fallbackImages) ? fallbackImages : [];
  }
  let parsed = rawExistingImages;
  if (typeof rawExistingImages === 'string') {
    parsed = JSON.parse(rawExistingImages);
  }
  if (!Array.isArray(parsed)) {
    throw new Error('existingImages must be an array');
  }
  return parsed.filter(
    (url) => typeof url === 'string' && CLOUDINARY_URL_RE.test(url.trim())
  );
};

// GET /api/products (Public, 30s in-memory cache + browser SWR)
router.get('/', async (req, res) => {
  try {
    const cached = getProductsMemoryCache();
    if (cached) {
      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.set('X-Cache', 'HIT');
      return res.json(cached);
    }

    const products = await Product.find().sort({ createdAt: -1 }).lean();
    const formatted = products.map(formatProductResponse);
    setProductsMemoryCache(formatted);
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.set('X-Cache', 'MISS');
    res.json(formatted);
  } catch (error) {
    console.error('Fetch products error:', error);
    res.status(500).json({ message: 'Failed to load products' });
  }
});

// GET /api/products/:id (Public, cached)
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const product = await Product.findById(req.params.id).lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json(formatProductResponse(product));
  } catch (error) {
    console.error('Fetch single product error:', error);
    res.status(500).json({ message: 'Failed to load product details' });
  }
});

// POST /api/products (Admin only)
router.post('/', protectAdmin, upload.array('images', 10), async (req, res) => {
  try {
    const { title, description, price, category, variants, sizes } = req.body;

    if (!title || !description || price === undefined) {
      return res.status(400).json({ message: 'Title, description, and price are required' });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Price must be a positive number' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one product image is required' });
    }

    let normalized;
    try {
      normalized = normalizeSizeEntries(variants, sizes);
    } catch (err) {
      return res.status(400).json({ message: err.message || 'Invalid sizes/variants JSON format' });
    }

    const uploadResults = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, 'tshirt-store'))
    );
    const imageUrls = uploadResults.map((r) => r.secure_url);

    const product = await Product.create({
      title: title.trim(),
      description: description.trim(),
      price: numericPrice,
      category: category?.trim() || 'T-Shirt',
      images: imageUrls,
      variants: normalized.variants,
      sizes: normalized.sizes,
    });

    invalidateProductsMemoryCache();
    res.status(201).json(formatProductResponse(product));
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: error.message || 'Failed to create product' });
  }
});

// PUT /api/products/:id (Admin only - supports multipart/form-data for image + text/stock updates)
router.put('/:id', protectAdmin, upload.array('images', 10), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const { title, description, price, category, variants, sizes, existingImages } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: 'Title cannot be empty' });
      }
      product.title = String(title).trim();
    }

    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ message: 'Description cannot be empty' });
      }
      product.description = String(description).trim();
    }

    if (category !== undefined) {
      product.category = String(category).trim() || 'T-Shirt';
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ message: 'Price must be a positive number' });
      }
      product.price = numericPrice;
    }

    if (variants !== undefined || sizes !== undefined) {
      try {
        const normalized = normalizeSizeEntries(variants, sizes);
        product.variants = normalized.variants;
        product.sizes = normalized.sizes;
      } catch (err) {
        return res.status(400).json({ message: err.message || 'Invalid sizes format' });
      }
    }

    let keptImages;
    try {
      keptImages = parseExistingImages(existingImages, product.images);
    } catch {
      return res.status(400).json({ message: 'Invalid existingImages JSON format' });
    }

    let newlyUploadedUrls = [];
    if (req.files && req.files.length > 0) {
      const uploadResults = await Promise.all(
        req.files.map((file) => uploadBufferToCloudinary(file.buffer, 'tshirt-store'))
      );
      newlyUploadedUrls = uploadResults.map((r) => r.secure_url);
    }

    const mergedImages = [...keptImages, ...newlyUploadedUrls];
    if (mergedImages.length === 0) {
      return res.status(400).json({ message: 'Product must have at least one image' });
    }
    product.images = mergedImages;

    const updated = await product.save();
    invalidateProductsMemoryCache();
    res.json(formatProductResponse(updated));
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: error.message || 'Failed to update product' });
  }
});

// DELETE /api/products/:id (Admin only)
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Product not found' });
    }

    invalidateProductsMemoryCache();
    res.json({ message: 'Product deleted successfully', id: req.params.id });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

export default router;
