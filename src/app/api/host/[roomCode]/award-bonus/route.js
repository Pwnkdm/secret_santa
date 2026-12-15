import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState, getIO } from '@/lib/timerManager';

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const { participantId, points } = await request.json().catch(() => ({}));
    const pts = Number(points) || 0;
    const participant = await Participant.findOne({ _id: participantId, roomId: room._id });
    if (!participant) return NextResponse.json({ error: 'Participant not found.' }, { status: 404 });

    participant.score += pts;
    participant.bonusScore += pts;
    participant.lastScoreDelta = pts;
    await participant.save();

    const io = getIO();
    io?.to(`room:${code}`).emit('room:event', {
      type: 'bonus_awarded',
      participantName: participant.realName,
      points: pts,
    });

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch {
    return NextResponse.json({ error: 'Failed to award bonus points.' }, { status: 500 });
  }
}
