import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';

export async function GET(_request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const code = roomCode.toUpperCase();
    const room = await Room.findOne({ code });
    if (!room) {
      return NextResponse.json({ error: 'Room code not found.' }, { status: 404 });
    }

    const participants = await Participant.find({ roomId: room._id })
      .sort({ officialId: 1, realName: 1 })
      .select('officialId realName codename department photoUrl joined')
      .lean();

    return NextResponse.json({
      room: {
        code: room.code,
        title: room.title,
        status: room.status,
        currentGame: room.currentGame,
      },
      participants: participants.map((p) => ({
        _id: String(p._id),
        officialId: p.officialId,
        realName: p.realName,
        codename: p.codename,
        department: p.department,
        photoUrl: p.photoUrl,
        joined: p.joined,
      })),
    });
  } catch (err) {
    console.error('[Rooms] Public lookup error:', err);
    return NextResponse.json({ error: 'Failed to inspect room.' }, { status: 500 });
  }
}
