import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { AnonymousFact } from '@/lib/models/AnonymousFact';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState } from '@/lib/timerManager';

export async function PATCH(request, context) {
  try {
    await connectDB();
    const { roomCode, id } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const fact = await AnonymousFact.findOne({ _id: id, roomId: room._id });
    if (!fact) return NextResponse.json({ error: 'Fact not found' }, { status: 404 });

    const { factText, participantId, points, timeLimitSec } = await request.json().catch(() => ({}));
    if (factText !== undefined) fact.factText = String(factText).trim();
    if (participantId !== undefined) fact.participantId = participantId;
    if (points !== undefined) fact.points = Number(points) || 100;
    if (timeLimitSec !== undefined) fact.timeLimitSec = Number(timeLimitSec) || 30;
    await fact.save();

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch {
    return NextResponse.json({ error: 'Failed to update fact.' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  try {
    await connectDB();
    const { roomCode, id } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    await AnonymousFact.deleteOne({ _id: id, roomId: room._id });
    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch {
    return NextResponse.json({ error: 'Failed to delete fact.' }, { status: 500 });
  }
}
