import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { RedEnvelope } from '@/lib/models/RedEnvelope';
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

    const { label, challengeType, title, prompt, clues, bonusPoints } =
      await request.json().catch(() => ({}));
    const count = await RedEnvelope.countDocuments({ roomId: room._id });
    await RedEnvelope.create({
      roomId: room._id,
      label: label || `SEAL ${count + 1}`,
      challengeType: challengeType || 'office_incident',
      title: String(title || 'Mystery Challenge').trim(),
      prompt: String(prompt || '').trim(),
      clues: Array.isArray(clues) ? clues : [],
      bonusPoints: Number(bonusPoints) || 100,
      order: count,
    });

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to add envelope.' }, { status: 500 });
  }
}
