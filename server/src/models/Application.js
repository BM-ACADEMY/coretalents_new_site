import mongoose from 'mongoose';

export const APPLICATION_STATUSES = Object.freeze([
  'new',
  'screening',
  'shortlisted',
  'interview',
  'offered',
  'hired',
  'rejected',
]);

const applicationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  jobTitle: { type: String, required: true, trim: true },
  location: { type: String, default: '', trim: true },
  appliedDate: { type: Date, default: Date.now },
  status: { type: String, enum: APPLICATION_STATUSES, default: 'new' },
  resumeKey: { type: String, default: '', trim: true },
}, { timestamps: true });

applicationSchema.index({ appliedDate: -1 });
applicationSchema.index({ status: 1, appliedDate: -1 });
applicationSchema.index({ jobTitle: 1 });

export default mongoose.model('Application', applicationSchema);
