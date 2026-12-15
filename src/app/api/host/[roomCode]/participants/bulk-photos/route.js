import path from 'path';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { saveUploadedPhoto } from '@/lib/uploadHelper';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState } from '@/lib/timerManager';

function nameFromFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  return base.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const auth = verifyHostRequest(request, roomCode);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const formData = await request.formData();
    const files = formData.getAll('photos').filter((f) => f && typeof f.arrayBuffer === 'function');
    if (!files.length) return NextResponse.json({ error: 'No photos uploaded.' }, { status: 400 });

    const roster = await Participant.find({ roomId: room._id });
    let matchedCount = 0;

    for (const file of files) {
      const guessed = nameFromFilename(file.name || '');
      const existing = roster.find(
        (p) => guessed === p.realName.toLowerCase() || guessed.startsWith(p.realName.toLowerCase())
      );
      if (existing) {
        existing.photoUrl = await saveUploadedPhoto(code, file);
        await existing.save();
        matchedCount++;
      }
    }

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state, uploadedCount: matchedCount });
  } catch (err) {
    console.error('[Host] Bulk photo error:', err);
    return NextResponse.json({ error: err.message || 'Bulk photo upload failed.' }, { status: 500 });
  }
}
