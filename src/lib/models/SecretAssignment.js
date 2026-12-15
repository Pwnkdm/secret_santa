import mongoose from 'mongoose';

const secretAssignmentSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    santaParticipantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
    recipientParticipantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
    revealOrder: { type: Number, default: 0 },
    revealed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

secretAssignmentSchema.index({ roomId: 1, recipientParticipantId: 1 }, { unique: true });

export const SecretAssignment =
  mongoose.models.SecretAssignment || mongoose.model('SecretAssignment', secretAssignmentSchema);
