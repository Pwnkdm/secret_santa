import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyHostRequest } from '@/lib/auth';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { SecretAssignment } from '@/lib/models/SecretAssignment';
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

    const { pairs } = await request.json().catch(() => ({}));
    if (!Array.isArray(pairs)) {
      return NextResponse.json({ error: 'Pairs array is required.' }, { status: 400 });
    }

    const validIds = new Set(
      (await Participant.find({ roomId: room._id }).select('_id').lean()).map((p) => String(p._id))
    );

    const recipientsSeen = new Set();
    const santasSeen = new Set();

    for (const pair of pairs) {
      const santaId = String(pair?.santaParticipantId || '');
      const recipientId = String(pair?.recipientParticipantId || '');

      if (!santaId || !recipientId) {
        return NextResponse.json(
          { error: 'Every pair must specify both Santa and Recipient.' },
          { status: 400 }
        );
      }
      if (!validIds.has(santaId) || !validIds.has(recipientId)) {
        return NextResponse.json(
          { error: 'Invalid participant ID in assignment pair.' },
          { status: 400 }
        );
      }
      if (santaId === recipientId) {
        return NextResponse.json(
          { error: 'A participant cannot be their own Secret Santa.' },
          { status: 400 }
        );
      }
      if (recipientsSeen.has(recipientId)) {
        return NextResponse.json(
          { error: 'Each recipient can only have one Secret Santa.' },
          { status: 400 }
        );
      }
      if (santasSeen.has(santaId)) {
        return NextResponse.json(
          { error: 'Each Secret Santa can only be assigned to one recipient.' },
          { status: 400 }
        );
      }
      recipientsSeen.add(recipientId);
      santasSeen.add(santaId);
    }

    await SecretAssignment.deleteMany({ roomId: room._id });
    if (pairs.length > 0) {
      await SecretAssignment.insertMany(
        pairs.map((p, idx) => ({
          roomId: room._id,
          santaParticipantId: p.santaParticipantId,
          recipientParticipantId: p.recipientParticipantId,
          revealOrder: idx,
          revealed: false,
        }))
      );
    }

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state });
  } catch (err) {
    console.error('[Host] Save assignments error:', err);
    return NextResponse.json({ error: 'Failed to save assignments.' }, { status: 500 });
  }
}
