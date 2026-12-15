import mongoose from 'mongoose';

const christmasClueSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    type: {
      type: String,
      enum: ['emoji', 'riddle', 'scramble', 'number_code', 'missing_letter'],
      required: true,
    },
    title: { type: String, default: '' },
    prompt: { type: String, required: true },
    hint: { type: String, default: '' },
    answer: { type: String, required: true },
    acceptableAnswers: { type: [String], default: [] },
    points: { type: Number, default: 150 },
    timeLimitSec: { type: Number, default: 40 },
    order: { type: Number, default: 0 },
    revealed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ChristmasClue =
  mongoose.models.ChristmasClue || mongoose.model('ChristmasClue', christmasClueSchema);
