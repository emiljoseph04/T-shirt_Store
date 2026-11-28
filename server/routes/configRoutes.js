import express from 'express';

const router = express.Router();

// GET /api/config/upi (Public)
router.get('/upi', (req, res) => {
  res.json({
    merchantUpiId: process.env.MERCHANT_UPI_ID || '',
    merchantName: process.env.MERCHANT_NAME || 'TShirtStore',
  });
});

export default router;
