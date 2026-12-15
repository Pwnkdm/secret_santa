import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyPlayerRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { Submission } from '@/lib/models/Submission';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState } from '@/lib/timerManager';

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const auth = verifyPlayerRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });

    if (!room) return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
    if (room.status === 'paused') {
      return NextResponse.json({ error: 'Game is currently paused by the host.' }, { status: 400 });
    }
    if (room.currentGame !== 4 || room.gameState?.phase !== 'active') {
      return NextResponse.json({ error: 'Submissions are currently locked.' }, { status: 400 });
    }
    if (room.gameState?.timerEndsAt && Date.now() > room.gameState.timerEndsAt + 750) {
      return NextResponse.json({ error: 'Time expired! Submissions are closed.' }, { status: 400 });
    }

    const { predictions } = await request.json().catch(() => ({}));
    if (!Array.isArray(predictions) || predictions.length === 0) {
      return NextResponse.json({ error: 'Please select at least one prediction.' }, { status: 400 });
    }

    const validParticipantIds = new Set(
      (await Participant.find({ roomId: room._id }).select('_id').lean()).map((p) => String(p._id))
    );

    const cleanPredictions = [];
    const seenRecipients = new Set();
    const seenSantas = new Set();

    for (const p of predictions) {
      const recipientId = String(p?.recipientId || '');
      const predictedSantaId = String(p?.predictedSantaId || '');
      if (!recipientId || !predictedSantaId) continue;

      if (!validParticipantIds.has(recipientId) || !validParticipantIds.has(predictedSantaId)) {
        return NextResponse.json({ error: 'Invalid participant in prediction.' }, { status: 400 });
      }
      if (recipientId === predictedSantaId) {
        return NextResponse.json(
          { error: 'A participant cannot be predicted as their own Secret Santa.' },
          { status: 400 }
        );
      }
      if (seenRecipients.has(recipientId)) {
        return NextResponse.json(
          { error: 'Duplicate recipient in predictions.' },
          { status: 400 }
        );
      }
      if (seenSantas.has(predictedSantaId)) {
        return NextResponse.json(
          { error: 'Each suspect can only be selected once across your predictions.' },
          { status: 400 }
        );
      }
      seenRecipients.add(recipientId);
      seenSantas.add(predictedSantaId);
      cleanPredictions.push({ recipientId, predictedSantaId });
    }

    if (cleanPredictions.length === 0) {
      return NextResponse.json({ error: 'Please select at least one valid prediction.' }, { status: 400 });
    }

    await Submission.findOneAndUpdate(
      {
        roomId: room._id,
        roundKey: 'suspect-board',
        participantId: auth.auth.participantId,
      },
      {
        $set: {
          gameNumber: 4,
          predictions: cleanPredictions,
          submittedAt: new Date(),
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    await broadcastRoomState(room);
    const state = await buildRoomState(room, {
      role: 'player',
      participantId: auth.auth.participantId,
    });
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    console.error('[Player] Suspect board submit error:', err);
    return NextResponse.json({ error: 'Failed to file Suspect Board dossier.' }, { status: 500 });
  }
}
