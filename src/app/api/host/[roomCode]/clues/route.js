import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { ChristmasClue } from '@/lib/models/ChristmasClue';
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

    const { type, title, prompt, hint, answer, acceptableAnswers, points, timeLimitSec } =
      await request.json().catch(() => ({}));
    if (!type || !prompt || !answer) {
      return NextResponse.json({ error: 'Clue type, prompt, and answer are required.' }, { status: 400 });
    }

    const count = await ChristmasClue.countDocuments({ roomId: room._id });
    const extraAnswers = Array.isArray(acceptableAnswers)
      ? acceptableAnswers
      : String(acceptableAnswers || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    await ChristmasClue.create({
      roomId: room._id,
      type,
      title: String(title || '').trim(),
      prompt: String(prompt).trim(),
      hint: String(hint || '').trim(),
      answer: String(answer).trim(),
      acceptableAnswers: [String(answer).trim(), ...extraAnswers],
      points: Number(points) || 150,
      timeLimitSec: Number(timeLimitSec) || 40,
      order: count,
    });

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to add clue.' }, { status: 500 });
  }
}
