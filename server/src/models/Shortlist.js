import mongoose from 'mongoose';

const shortlistSchema = new mongoose.Schema({
  requirementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
  candidateId: { type: String, required: true, trim: true },
  note: { type: String, default: '', trim: true },
  addedBy: { type: String, required: true, trim: true },
}, { timestamps: true });

shortlistSchema.index({ requirementId: 1, candidateId: 1 }, { unique: true });

export default mongoose.model('Shortlist', shortlistSchema);
