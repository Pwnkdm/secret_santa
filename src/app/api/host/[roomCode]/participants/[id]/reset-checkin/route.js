import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { generateRandomSecret, verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState } from '@/lib/timerManager';

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode, id } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const participant = await Participant.findOne({ _id: id, roomId: room._id });
    if (!participant) return NextResponse.json({ error: 'Participant not found.' }, { status: 404 });

    participant.joined = false;
    participant.online = false;
    participant.playerSecret = generateRandomSecret();
    await participant.save();

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch (err) {
    console.error('[Host] Reset check-in error:', err);
    return NextResponse.json({ error: 'Failed to reset check-in.' }, { status: 500 });
  }
}
