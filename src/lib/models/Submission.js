import mongoose from 'mongoose';

const predictionEntrySchema = new mongoose.Schema(
  {
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
    predictedSantaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    gameNumber: { type: Number, required: true, enum: [2, 3, 4] },
    roundKey: { type: String, required: true },
    participantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
    guessedParticipantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', default: null },
    textAnswer: { type: String, default: '' },
    predictions: { type: [predictionEntrySchema], default: [] },
    isCorrect: { type: Boolean, default: false },
    correctCount: { type: Number, default: 0 },
    pointsAwarded: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

submissionSchema.index({ roomId: 1, roundKey: 1, participantId: 1 }, { unique: true });

export const Submission = mongoose.models.Submission || mongoose.model('Submission', submissionSchema);
