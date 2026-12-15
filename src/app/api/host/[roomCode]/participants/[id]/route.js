import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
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

    const participant = await Participant.findOne({ _id: id, roomId: room._id });
    if (!participant) return NextResponse.json({ error: 'Participant not found.' }, { status: 404 });

    const { codename, department, score, bonusScore } = await request.json().catch(() => ({}));
    if (codename !== undefined) participant.codename = String(codename).trim();
    if (department !== undefined) participant.department = String(department).trim();
    if (typeof score === 'number') participant.score = score;
    if (typeof bonusScore === 'number') participant.bonusScore = bonusScore;

    await participant.save();
    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch (err) {
    console.error('[Host] Update participant error:', err);
    return NextResponse.json({ error: 'Failed to update participant.' }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { roomCode } = await context.params;
  const auth = verifyHostRequest(request, roomCode);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  return NextResponse.json(
    { error: 'The 14 official detectives cannot be removed from the case.' },
    { status: 403 }
  );
}
