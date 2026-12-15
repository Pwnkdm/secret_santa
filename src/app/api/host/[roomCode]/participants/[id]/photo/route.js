import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { saveUploadedPhoto } from '@/lib/uploadHelper';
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

    const formData = await request.formData();
    const file = formData.get('photo');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ error: 'Photo file is required.' }, { status: 400 });
    }

    participant.photoUrl = await saveUploadedPhoto(code, file);
    await participant.save();

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch (err) {
    console.error('[Host] Replace photo error:', err);
    return NextResponse.json({ error: err.message || 'Failed to update photo.' }, { status: 500 });
  }
}
