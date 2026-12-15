import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Room } from '@/lib/models/Room';
import { signToken, verifyPasscode } from '@/lib/auth';
import { buildRoomState } from '@/lib/stateSerializer';

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const code = roomCode.toUpperCase();
    const { hostPasscode } = await request.json().catch(() => ({}));

    const room = await Room.findOne({ code });
    if (!room) {
      return NextResponse.json({ error: 'Case room not found.' }, { status: 404 });
    }

    if (!verifyPasscode(String(hostPasscode || '').trim(), room.hostPasscodeHash)) {
      return NextResponse.json({ error: 'Invalid host passcode.' }, { status: 401 });
    }

    const hostToken = signToken({ role: 'host', roomCode: room.code, roomId: String(room._id) });
    const state = await buildRoomState(room, { role: 'host' });

    return NextResponse.json({ roomCode: room.code, hostToken, state });
  } catch (err) {
    console.error('[Rooms] Host auth error:', err);
    return NextResponse.json({ error: 'Authentication failed.' }, { status: 500 });
  }
}
