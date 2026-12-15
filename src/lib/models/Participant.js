import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    officialId: { type: Number, required: true },
    realName: { type: String, required: true, trim: true },
    codename: { type: String, default: '', trim: true },
    department: { type: String, default: '', trim: true },
    photoUrl: { type: String, default: '' },
    joined: { type: Boolean, default: false },
    online: { type: Boolean, default: false },
    playerSecret: { type: String, required: true },
    score: { type: Number, default: 0 },
    bonusScore: { type: Number, default: 0 },
    correctGuesses: { type: Number, default: 0 },
    lastScoreDelta: { type: Number, default: 0 },
  },
  { timestamps: true }
);

participantSchema.index({ roomId: 1, officialId: 1 }, { unique: true });
participantSchema.index({ roomId: 1, realName: 1 });

export const Participant = mongoose.models.Participant || mongoose.model('Participant', participantSchema);
