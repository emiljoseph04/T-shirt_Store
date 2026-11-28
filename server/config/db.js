import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';

const BCRYPT_PREFIX_RE = /^\$2[aby]\$\d{2}\$/;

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
    const isAlreadyHashed = BCRYPT_PREFIX_RE.test(adminPassword);
    const passwordMatches = isAlreadyHashed
      ? existing.password === adminPassword
      : await bcrypt.compare(adminPassword, existing.password);

    if (!passwordMatches) {
      existing.password = adminPassword;
      await existing.save();
      console.log(`Repaired admin password hash in MongoDB: ${existing.email}`);
    }

    return existing;
  }

  // Pass plain-text password so Admin pre('save') hashes it exactly once
  const created = await Admin.create({
    email: normalizedEmail,
    password: adminPassword,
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
