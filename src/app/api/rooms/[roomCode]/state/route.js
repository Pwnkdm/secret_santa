import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Room } from '@/lib/models/Room';
import { extractBearerToken, verifyToken } from '@/lib/auth';
import { buildRoomState } from '@/lib/stateSerializer';

export async function GET(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) {
      return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
    }

    const token = extractBearerToken(request);
    let role = 'projector';
    let participantId = null;

    if (token) {
      try {
        const decoded = verifyToken(token);
        if (decoded.roomCode === code) {
          if (decoded.role === 'host') role = 'host';
          if (decoded.role === 'player') {
            role = 'player';
            participantId = decoded.participantId;
          }
        }
      } catch {
        // Fallback to projector sanitized state
      }
    }

    const state = await buildRoomState(room, { role, participantId });
    return NextResponse.json(state);
  } catch (err) {
    console.error('[Rooms] State error:', err);
    return NextResponse.json({ error: 'Failed to load room state.' }, { status: 500 });
  }
}
