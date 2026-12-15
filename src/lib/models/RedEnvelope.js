import mongoose from 'mongoose';

const redEnvelopeSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    label: { type: String, required: true },
    challengeType: {
      type: String,
      enum: ['imitate', 'sing', 'three_clues', 'office_incident', 'compliment', 'bonus_riddle', 'dance'],
      required: true,
    },
    title: { type: String, required: true },
    prompt: { type: String, required: true },
    clues: { type: [String], default: [] },
    bonusPoints: { type: Number, default: 100 },
    opened: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const RedEnvelope =
  mongoose.models.RedEnvelope || mongoose.model('RedEnvelope', redEnvelopeSchema);
