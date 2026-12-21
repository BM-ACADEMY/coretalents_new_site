import mongoose from 'mongoose';
import { STAFF_ROLES } from '../config/permissions.js';

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: STAFF_ROLES, default: 'admin' },
  permissions: { type: [String], default: undefined },
}, { timestamps: true });

export default mongoose.model('Admin', adminSchema);
