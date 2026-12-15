import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { AnonymousFact } from '@/lib/models/AnonymousFact';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState } from '@/lib/timerManager';

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const { factText, participantId, points, timeLimitSec } = await request.json().catch(() => ({}));
    if (!factText || !participantId) {
      return NextResponse.json({ error: 'Fact text and target participant are required.' }, { status: 400 });
    }

    const count = await AnonymousFact.countDocuments({ roomId: room._id });
    await AnonymousFact.create({
      roomId: room._id,
      factText: String(factText).trim(),
      participantId,
      points: Number(points) || 100,
      timeLimitSec: Number(timeLimitSec) || 30,
      order: count,
    });

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to add anonymous fact.' }, { status: 500 });
  }
}
