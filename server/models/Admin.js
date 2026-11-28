import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const BCRYPT_PREFIX_RE = /^\$2[aby]\$\d{2}\$/;

const adminSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      default: 'admin',
    },
  },
  {
    timestamps: true,
  }
);

adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  // Prevent double-hashing if a bcrypt hash is already present
  if (BCRYPT_PREFIX_RE.test(this.password)) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 10);
  next();
});

const Admin = mongoose.model('Admin', adminSchema);

export default Admin;
