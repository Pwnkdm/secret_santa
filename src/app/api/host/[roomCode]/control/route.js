import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { SecretAssignment } from '@/lib/models/SecretAssignment';
import { AnonymousFact } from '@/lib/models/AnonymousFact';
import { ChristmasClue } from '@/lib/models/ChristmasClue';
import { RedEnvelope } from '@/lib/models/RedEnvelope';
import { Submission } from '@/lib/models/Submission';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState, clearRoomTimer, scheduleRoomTimer } from '@/lib/timerManager';

function normalizeAnswer(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const { action, payload = {} } = await request.json().catch(() => ({}));

    switch (action) {
      case 'select_game': {
        clearRoomTimer(code);
        const gameNumber = Number(payload.gameNumber);
        room.currentGame = gameNumber;
        room.status = gameNumber === 1 ? 'lobby' : 'active';
        room.gameState = {
          phase: 'idle',
          questionIndex: 0,
          activeItemId: null,
          hintRevealed: false,
          timerEndsAt: null,
          timerDuration: 30,
          pausedRemainingMs: null,
          countdownEndsAt: null,
          suspectBoardScored: room.gameState?.suspectBoardScored || false,
          suspectBoardPairsRevealed: room.gameState?.suspectBoardPairsRevealed || false,
          finalStage: 'leaderboard',
          finalRevealIndex: room.gameState?.finalRevealIndex ?? -1,
          selectedPerformerId: null,
          lastScoredSummary: null,
        };
        break;
      }

      case 'start_countdown': {
        clearRoomTimer(code);
        const durationSec = Number(payload.durationSec) || 5;
        room.status = 'active';
        room.gameState.phase = 'countdown';
        room.gameState.countdownEndsAt = Date.now() + durationSec * 1000;
        room.gameState.timerDuration = durationSec;
        if (room.currentGame === 6) {
          room.gameState.finalStage = 'countdown';
        }
        await room.save();
        scheduleRoomTimer(room);
        await broadcastRoomState(room);
        const state = await buildRoomState(room, { role: 'host' });
        return NextResponse.json({ state });
      }

      case 'start_round': {
        clearRoomTimer(code);
        const { itemId, durationSec } = payload;
        let dur = Number(durationSec) || 30;

        if (room.currentGame === 2 && itemId) {
          const fact = await AnonymousFact.findOne({ _id: itemId, roomId: room._id });
          if (!fact) return NextResponse.json({ error: 'Fact not found.' }, { status: 404 });
          fact.revealed = false;
          await fact.save();
          dur = Number(durationSec) || fact.timeLimitSec || 30;
          room.gameState.activeItemId = String(fact._id);
        } else if (room.currentGame === 3 && itemId) {
          const clue = await ChristmasClue.findOne({ _id: itemId, roomId: room._id });
          if (!clue) return NextResponse.json({ error: 'Clue not found.' }, { status: 404 });
          clue.revealed = false;
          await clue.save();
          dur = Number(durationSec) || clue.timeLimitSec || 40;
          room.gameState.activeItemId = String(clue._id);
        } else if (room.currentGame === 4) {
          dur = Number(durationSec) || 300;
          room.gameState.activeItemId = 'suspect-board';
        }

        room.status = 'active';
        room.gameState.phase = 'active';
        room.gameState.hintRevealed = false;
        room.gameState.timerDuration = dur;
        room.gameState.timerEndsAt = Date.now() + dur * 1000;
        room.gameState.pausedRemainingMs = null;
        room.gameState.lastScoredSummary = null;
        await room.save();
        scheduleRoomTimer(room);
        await broadcastRoomState(room);
        const state = await buildRoomState(room, { role: 'host' });
        return NextResponse.json({ state });
      }

      case 'pause_timer': {
        if (room.gameState.phase === 'active' && room.gameState.timerEndsAt) {
          clearRoomTimer(code);
          const remaining = Math.max(0, room.gameState.timerEndsAt - Date.now());
          room.gameState.pausedRemainingMs = remaining;
          room.gameState.timerEndsAt = null;
          room.status = 'paused';
        }
        break;
      }

      case 'resume_timer': {
        if (room.status === 'paused' && room.gameState.pausedRemainingMs != null) {
          room.gameState.timerEndsAt = Date.now() + room.gameState.pausedRemainingMs;
          room.gameState.pausedRemainingMs = null;
          room.status = 'active';
          await room.save();
          scheduleRoomTimer(room);
          await broadcastRoomState(room);
          const state = await buildRoomState(room, { role: 'host' });
          return NextResponse.json({ state });
        }
        break;
      }

      case 'lock_round': {
        clearRoomTimer(code);
        room.gameState.phase = 'locked';
        room.gameState.timerEndsAt = null;
        room.gameState.pausedRemainingMs = null;
        room.status = 'active';
        break;
      }

      case 'reveal_hint': {
        room.gameState.hintRevealed = true;
        break;
      }

      case 'reveal_answer': {
        clearRoomTimer(code);
        room.gameState.timerEndsAt = null;
        room.gameState.phase = 'revealing';
        room.status = 'active';

        if (room.currentGame === 2 && room.gameState.activeItemId) {
          const fact = await AnonymousFact.findOne({ _id: room.gameState.activeItemId, roomId: room._id });
          if (fact && !fact.revealed) {
            fact.revealed = true;
            await fact.save();

            const roundKey = `fact:${fact._id}`;
            const subs = await Submission.find({ roomId: room._id, roundKey });
            for (const sub of subs) {
              const correct = String(sub.guessedParticipantId) === String(fact.participantId);
              const pts = correct ? fact.points : 0;
              sub.isCorrect = correct;
              sub.pointsAwarded = pts;
              await sub.save();
              if (correct) {
                await Participant.updateOne(
                  { _id: sub.participantId },
                  { $inc: { score: pts, correctGuesses: 1 }, $set: { lastScoreDelta: pts } }
                );
              }
            }
          }
        } else if (room.currentGame === 3 && room.gameState.activeItemId) {
          const clue = await ChristmasClue.findOne({ _id: room.gameState.activeItemId, roomId: room._id });
          if (clue && !clue.revealed) {
            clue.revealed = true;
            await clue.save();

            const validSet = new Set(
              [clue.answer, ...(clue.acceptableAnswers || [])].map(normalizeAnswer).filter(Boolean)
            );
            const roundKey = `clue:${clue._id}`;
            const subs = await Submission.find({ roomId: room._id, roundKey });
            const basePts = room.gameState.hintRevealed ? Math.round(clue.points * 0.8) : clue.points;

            for (const sub of subs) {
              const normalized = normalizeAnswer(sub.textAnswer);
              const correct = validSet.has(normalized);
              const pts = correct ? basePts : 0;
              sub.isCorrect = correct;
              sub.pointsAwarded = pts;
              await sub.save();
              if (correct) {
                await Participant.updateOne(
                  { _id: sub.participantId },
                  { $inc: { score: pts, correctGuesses: 1 }, $set: { lastScoreDelta: pts } }
                );
              }
            }
          }
        }
        break;
      }

      case 'score_suspect_board': {
        clearRoomTimer(code);
        room.gameState.timerEndsAt = null;
        room.gameState.phase = 'revealing';

        const assignments = await SecretAssignment.find({ roomId: room._id }).lean();
        const truthMap = new Map(
          assignments.map((a) => [String(a.recipientParticipantId), String(a.santaParticipantId)])
        );
        const subs = await Submission.find({ roomId: room._id, roundKey: 'suspect-board' });
        const ptsPerMatch = Number(payload.pointsPerMatch) || 100;

        let bestAgent = null;
        let bestCount = -1;

        if (!room.gameState.suspectBoardScored) {
          for (const sub of subs) {
            let correctCount = 0;
            for (const pred of sub.predictions || []) {
              const trueSanta = truthMap.get(String(pred.recipientId));
              if (trueSanta && trueSanta === String(pred.predictedSantaId)) {
                correctCount++;
              }
            }
            const pts = correctCount * ptsPerMatch;
            sub.correctCount = correctCount;
            sub.pointsAwarded = pts;
            sub.isCorrect = correctCount > 0;
            await sub.save();

            const updated = await Participant.findByIdAndUpdate(
              sub.participantId,
              { $inc: { score: pts, correctGuesses: correctCount }, $set: { lastScoreDelta: pts } },
              { returnDocument: 'after' }
            );
            if (updated && correctCount > bestCount) {
              bestCount = correctCount;
              bestAgent = {
                officialId: updated.officialId,
                realName: updated.realName,
                codename: updated.codename,
                photoUrl: updated.photoUrl,
                correctCount,
                points: pts,
              };
            }
          }
          room.gameState.suspectBoardScored = true;
          room.gameState.lastScoredSummary = {
            totalSubmissions: subs.length,
            totalPairs: assignments.length,
            bestAgent,
          };
        }
        break;
      }

      case 'authorize_suspect_board_reveal': {
        await SecretAssignment.updateMany({ roomId: room._id }, { $set: { revealed: true } });
        room.gameState.suspectBoardPairsRevealed = true;
        room.gameState.phase = 'completed';
        break;
      }

      case 'pick_random_envelope': {
        const unopened = await RedEnvelope.find({ roomId: room._id, opened: false }).sort({ order: 1 });
        const pool = unopened.length ? unopened : await RedEnvelope.find({ roomId: room._id }).sort({ order: 1 });
        if (!pool.length) return NextResponse.json({ error: 'No envelopes available.' }, { status: 400 });

        const picked = pool[Math.floor(Math.random() * pool.length)];
        picked.opened = true;
        await picked.save();

        if (payload.pickPerformer) {
          const participants = await Participant.find({ roomId: room._id }).lean();
          const activePool = participants.filter((p) => p.joined);
          const pickFrom = activePool.length ? activePool : participants;
          if (pickFrom.length) {
            const perf = pickFrom[Math.floor(Math.random() * pickFrom.length)];
            room.gameState.selectedPerformerId = String(perf._id);
          }
        } else {
          room.gameState.selectedPerformerId = null;
        }

        room.gameState.activeItemId = String(picked._id);
        room.gameState.phase = 'revealing';
        break;
      }

      case 'open_envelope': {
        const env = await RedEnvelope.findOne({ _id: payload.envelopeId, roomId: room._id });
        if (!env) return NextResponse.json({ error: 'Envelope not found.' }, { status: 404 });
        env.opened = true;
        await env.save();

        if (payload.pickPerformer) {
          const participants = await Participant.find({ roomId: room._id }).lean();
          const activePool = participants.filter((p) => p.joined);
          const pickFrom = activePool.length ? activePool : participants;
          if (pickFrom.length) {
            const perf = pickFrom[Math.floor(Math.random() * pickFrom.length)];
            room.gameState.selectedPerformerId = String(perf._id);
          }
        } else {
          room.gameState.selectedPerformerId = payload.performerId || null;
        }

        room.gameState.activeItemId = String(env._id);
        room.gameState.phase = 'revealing';
        break;
      }

      case 'set_final_stage': {
        clearRoomTimer(code);
        room.currentGame = 6;
        room.gameState.finalStage = payload.stage || 'leaderboard';
        room.gameState.phase = payload.stage === 'complete' ? 'completed' : 'revealing';
        if (payload.stage === 'complete') {
          room.status = 'finished';
        }
        break;
      }

      case 'reveal_next_santa': {
        const assignments = await SecretAssignment.find({ roomId: room._id }).sort({ revealOrder: 1, createdAt: 1 });
        if (!assignments.length) {
          return NextResponse.json({ error: 'No Secret Santa assignments configured.' }, { status: 400 });
        }
        const nextIdx = (room.gameState.finalRevealIndex ?? -1) + 1;
        if (nextIdx < assignments.length) {
          assignments[nextIdx].revealed = true;
          await assignments[nextIdx].save();
          room.gameState.finalRevealIndex = nextIdx;
          room.gameState.finalStage = 'revealing';
          room.gameState.phase = 'revealing';
        } else {
          room.gameState.finalStage = 'complete';
          room.gameState.phase = 'completed';
          room.status = 'finished';
        }
        break;
      }

      case 'reset_game_progress': {
        clearRoomTimer(code);
        await Participant.updateMany(
          { roomId: room._id },
          { $set: { score: 0, bonusScore: 0, correctGuesses: 0, lastScoreDelta: 0 } }
        );
        await Submission.deleteMany({ roomId: room._id });
        await AnonymousFact.updateMany({ roomId: room._id }, { $set: { revealed: false } });
        await ChristmasClue.updateMany({ roomId: room._id }, { $set: { revealed: false } });
        await RedEnvelope.updateMany({ roomId: room._id }, { $set: { opened: false } });
        await SecretAssignment.updateMany({ roomId: room._id }, { $set: { revealed: false } });
        room.status = 'lobby';
        room.currentGame = 1;
        room.gameState = { phase: 'idle', finalStage: 'leaderboard', finalRevealIndex: -1 };
        break;
      }

      default:
        return NextResponse.json({ error: `Unknown control action: ${action}` }, { status: 400 });
    }

    await room.save();
    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch (err) {
    console.error('[Host] Control error:', err);
    return NextResponse.json({ error: 'Control command failed.' }, { status: 500 });
  }
}
