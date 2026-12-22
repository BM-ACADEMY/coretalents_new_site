import mongoose from 'mongoose';

const jobSeekerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, default: '', lowercase: true, trim: true },
  location: { type: String, default: '', trim: true },
  skills: { type: [String], default: [] },
  experienceLevel: { type: String, default: '', trim: true },
  resumeKey: { type: String, default: '', trim: true },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

jobSeekerSchema.index({ isDeleted: 1, deletedAt: 1 });
jobSeekerSchema.index({ location: 1 });
jobSeekerSchema.index({ experienceLevel: 1 });

export default mongoose.model('JobSeeker', jobSeekerSchema);
