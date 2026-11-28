import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = express.Router();

// POST /api/admin/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      return res.status(500).json({ message: 'Admin credentials not configured on server' });
    }

    const emailMatches = email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
    let passwordMatches = false;

    if (adminPassword.startsWith('$2a$') || adminPassword.startsWith('$2b$')) {
      passwordMatches = await bcrypt.compare(password, adminPassword);
    } else {
      passwordMatches = password === adminPassword;
    }

    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({ message: 'Invalid admin email or password' });
    }

    const token = jwt.sign(
      { email: adminEmail, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      admin: { email: adminEmail },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Server error during admin login' });
  }
});

export default router;
