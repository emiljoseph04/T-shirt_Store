import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';

const router = express.Router();
const STANDARD_SIZES = ['S', 'M', 'L', 'XL'];

const normalizeVariants = (rawVariants) => {
  let parsed = rawVariants;
  if (typeof rawVariants === 'string') {
    parsed = JSON.parse(rawVariants);
  }
  const stockMap = new Map();
  if (Array.isArray(parsed)) {
    for (const v of parsed) {
      if (v && STANDARD_SIZES.includes(v.size)) {
        const stockNum = Math.max(0, Math.floor(Number(v.stock) || 0));
        stockMap.set(v.size, stockNum);
      }
    }
  }
  return STANDARD_SIZES.map((size) => ({
    size,
    stock: stockMap.get(size) ?? 0,
  }));
};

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
  return parsed.filter((url) => typeof url === 'string' && url.trim().length > 0);
};

// GET /api/products (Public)
router.get('/', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    console.error('Fetch products error:', error);
    res.status(500).json({ message: 'Failed to load products' });
  }
});

// GET /api/products/:id (Public)
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    console.error('Fetch single product error:', error);
    res.status(500).json({ message: 'Failed to load product details' });
  }
});

// POST /api/products (Admin only)
router.post('/', protectAdmin, upload.array('images', 10), async (req, res) => {
  try {
    const { title, description, price, category, variants } = req.body;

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

    let normalizedVariants;
    try {
      normalizedVariants = normalizeVariants(variants);
    } catch {
      return res.status(400).json({ message: 'Invalid variants JSON format' });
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
      variants: normalizedVariants,
    });

    res.status(201).json(product);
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

    const { title, description, price, category, variants, existingImages } = req.body;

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

    if (variants !== undefined) {
      try {
        product.variants = normalizeVariants(variants);
      } catch {
        return res.status(400).json({ message: 'Invalid variants format' });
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
    res.json(updated);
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

    res.json({ message: 'Product deleted successfully', id: req.params.id });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

export default router;
