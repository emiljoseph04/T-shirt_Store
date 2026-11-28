import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';

export const ensureAdminExists = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.warn('ADMIN_EMAIL or ADMIN_PASSWORD not set; skipping admin auto-seed.');
    return null;
  }

  const normalizedEmail = adminEmail.trim().toLowerCase();
  const existing = await Admin.findOne({ email: normalizedEmail });

  if (existing) {
    return existing;
  }

  const isAlreadyHashed =
    adminPassword.startsWith('$2a$') ||
    adminPassword.startsWith('$2b$') ||
    adminPassword.startsWith('$2y$');

  const hashedPassword = isAlreadyHashed
    ? adminPassword
    : await bcrypt.hash(adminPassword, 10);

  const created = await Admin.create({
    email: normalizedEmail,
    password: hashedPassword,
    role: 'admin',
  });

  console.log(`Admin account seeded in MongoDB: ${created.email}`);
  return created;
};

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    await ensureAdminExists();
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
