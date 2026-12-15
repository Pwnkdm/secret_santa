import mongoose from 'mongoose';

const gameStateSchema = new mongoose.Schema(
  {
    phase: {
      type: String,
      enum: ['idle', 'countdown', 'active', 'locked', 'revealing', 'completed'],
      default: 'idle',
    },
    questionIndex: { type: Number, default: 0 },
    activeItemId: { type: String, default: null },
    hintRevealed: { type: Boolean, default: false },
    timerEndsAt: { type: Number, default: null },
    timerDuration: { type: Number, default: 30 },
    pausedRemainingMs: { type: Number, default: null },
    countdownEndsAt: { type: Number, default: null },
    suspectBoardScored: { type: Boolean, default: false },
    suspectBoardPairsRevealed: { type: Boolean, default: false },
    finalStage: {
      type: String,
      enum: ['leaderboard', 'podium', 'countdown', 'revealing', 'complete'],
      default: 'leaderboard',
    },
    finalRevealIndex: { type: Number, default: -1 },
    selectedPerformerId: { type: String, default: null },
    lastScoredSummary: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, default: 'THE SECRET FILES 2026' },
    hostPasscodeHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['lobby', 'active', 'paused', 'finished'],
      default: 'lobby',
    },
    currentGame: { type: Number, default: 1, min: 0, max: 6 },
    gameState: { type: gameStateSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export const Room = mongoose.models.Room || mongoose.model('Room', roomSchema);
