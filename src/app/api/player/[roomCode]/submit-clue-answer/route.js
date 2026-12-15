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
    if (room.currentGame !== 3 || room.gameState?.phase !== 'active') {
      return NextResponse.json({ error: 'Submissions are currently locked.' }, { status: 400 });
    }
    if (room.gameState?.timerEndsAt && Date.now() > room.gameState.timerEndsAt + 750) {
      return NextResponse.json({ error: 'Time expired! Submissions are closed.' }, { status: 400 });
    }

    const { clueId, textAnswer } = await request.json().catch(() => ({}));
    if (!clueId || clueId !== room.gameState.activeItemId) {
      return NextResponse.json({ error: 'This clue is no longer active.' }, { status: 400 });
    }
    if (!textAnswer || !String(textAnswer).trim()) {
      return NextResponse.json({ error: 'Please enter an answer.' }, { status: 400 });
    }

    await Submission.findOneAndUpdate(
      {
        roomId: room._id,
        roundKey: `clue:${clueId}`,
        participantId: auth.auth.participantId,
      },
      {
        $set: {
          gameNumber: 3,
          textAnswer: String(textAnswer).trim(),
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
    console.error('[Player] Clue submit error:', err);
    return NextResponse.json({ error: 'Failed to submit answer.' }, { status: 500 });
  }
}
