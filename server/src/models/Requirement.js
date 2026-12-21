import mongoose from 'mongoose';

export const REQUIREMENT_STATUSES = Object.freeze(['Open', 'In Progress', 'Closed']);

const requirementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  openings: { type: Number, required: true, min: 1, default: 1 },
  skills: { type: [String], default: [] },
  experience: { type: String, default: '', trim: true },
  location: { type: String, default: '', trim: true },
  notes: { type: String, default: '', trim: true },
  status: { type: String, enum: REQUIREMENT_STATUSES, default: 'Open' },
  createdBy: { type: String, required: true, trim: true },
}, { timestamps: true });

requirementSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Requirement', requirementSchema);
