import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { ChristmasClue } from '@/lib/models/ChristmasClue';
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

    const clue = await ChristmasClue.findOne({ _id: id, roomId: room._id });
    if (!clue) return NextResponse.json({ error: 'Clue not found' }, { status: 404 });

    const { type, title, prompt, hint, answer, acceptableAnswers, points, timeLimitSec } =
      await request.json().catch(() => ({}));
    if (type !== undefined) clue.type = type;
    if (title !== undefined) clue.title = String(title).trim();
    if (prompt !== undefined) clue.prompt = String(prompt).trim();
    if (hint !== undefined) clue.hint = String(hint).trim();
    if (answer !== undefined) clue.answer = String(answer).trim();
    if (acceptableAnswers !== undefined) {
      clue.acceptableAnswers = Array.isArray(acceptableAnswers)
        ? acceptableAnswers
        : String(acceptableAnswers)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (points !== undefined) clue.points = Number(points) || 150;
    if (timeLimitSec !== undefined) clue.timeLimitSec = Number(timeLimitSec) || 40;
    await clue.save();

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch {
    return NextResponse.json({ error: 'Failed to update clue.' }, { status: 500 });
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

    await ChristmasClue.deleteOne({ _id: id, roomId: room._id });
    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch {
    return NextResponse.json({ error: 'Failed to delete clue.' }, { status: 500 });
  }
}
