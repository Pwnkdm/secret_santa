import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Room } from '@/lib/models/Room';
import { generateRoomCode, hashPasscode, signToken } from '@/lib/auth';
import { seedRoomDefaults } from '@/lib/seedDefaults';
import { buildRoomState } from '@/lib/stateSerializer';

export async function POST(request) {
  try {
    await connectDB();
    const { title, hostPasscode } = await request.json().catch(() => ({}));
    if (!hostPasscode || String(hostPasscode).trim().length < 4) {
      return NextResponse.json(
        { error: 'Host passcode must be at least 4 characters.' },
        { status: 400 }
      );
    }

    let code = generateRoomCode();
    while (await Room.exists({ code })) {
      code = generateRoomCode();
    }

    const room = await Room.create({
      code,
      title: (title || 'THE SECRET FILES 2026').trim(),
      hostPasscodeHash: hashPasscode(String(hostPasscode).trim()),
      status: 'lobby',
      currentGame: 1,
      gameState: { phase: 'idle' },
    });

    await seedRoomDefaults(room._id);

    const hostToken = signToken({ role: 'host', roomCode: room.code, roomId: String(room._id) });
    const state = await buildRoomState(room, { role: 'host' });

    return NextResponse.json({ roomCode: room.code, hostToken, state }, { status: 201 });
  } catch (err) {
    console.error('[Rooms] Create error:', err);
    return NextResponse.json({ error: 'Failed to create room.' }, { status: 500 });
  }
}
