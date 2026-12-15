import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyPlayerRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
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
    if (room.currentGame !== 2 || room.gameState?.phase !== 'active') {
      return NextResponse.json({ error: 'Submissions are currently locked.' }, { status: 400 });
    }
    if (room.gameState?.timerEndsAt && Date.now() > room.gameState.timerEndsAt + 750) {
      return NextResponse.json({ error: 'Time expired! Submissions are closed.' }, { status: 400 });
    }

    const { factId, guessedParticipantId } = await request.json().catch(() => ({}));
    if (!factId || factId !== room.gameState.activeItemId) {
      return NextResponse.json({ error: 'This witness file is no longer active.' }, { status: 400 });
    }
    if (!guessedParticipantId) {
      return NextResponse.json({ error: 'Please select a suspect.' }, { status: 400 });
    }

    await Submission.findOneAndUpdate(
      {
        roomId: room._id,
        roundKey: `fact:${factId}`,
        participantId: auth.auth.participantId,
      },
      {
        $set: {
          gameNumber: 2,
          guessedParticipantId,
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
    console.error('[Player] Fact guess error:', err);
    return NextResponse.json({ error: 'Failed to submit guess.' }, { status: 500 });
  }
}
