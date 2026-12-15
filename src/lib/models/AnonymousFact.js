import mongoose from 'mongoose';

const anonymousFactSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    factText: { type: String, required: true, trim: true },
    participantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
    points: { type: Number, default: 100 },
    timeLimitSec: { type: Number, default: 30 },
    order: { type: Number, default: 0 },
    revealed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const AnonymousFact =
  mongoose.models.AnonymousFact || mongoose.model('AnonymousFact', anonymousFactSchema);
