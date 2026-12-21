import mongoose from 'mongoose';

const teamActivityLogSchema = new mongoose.Schema({
  actorId: { type: String, required: true },
  actorEmail: { type: String, required: true },
  actorRole: { type: String, required: true },
  action: { type: String, required: true },
  filters: { type: mongoose.Schema.Types.Mixed, default: {} },
  resultCount: { type: Number, default: 0 },
}, { timestamps: true });

teamActivityLogSchema.index({ createdAt: -1 });
teamActivityLogSchema.index({ actorId: 1, createdAt: -1 });

export default mongoose.model('TeamActivityLog', teamActivityLogSchema);
