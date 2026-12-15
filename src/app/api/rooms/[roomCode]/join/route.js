import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Room } from '@/lib/models/Room';
import { Participant } from '@/lib/models/Participant';
import { signToken } from '@/lib/auth';
import { buildRoomState } from '@/lib/stateSerializer';
import { broadcastRoomState } from '@/lib/timerManager';

export async function POST(request, context) {
  try {
    await connectDB();
    const { roomCode } = await context.params;
    const code = roomCode.toUpperCase();
    const { participantId, realName, codename, playerSecret } = await request.json().catch(() => ({}));

    const room = await Room.findOne({ code });
    if (!room) {
      return NextResponse.json({ error: 'Room code not found.' }, { status: 404 });
    }

    let participant = null;
    let reconnectingWithSecret = false;

    if (playerSecret) {
      participant = await Participant.findOne({ roomId: room._id, playerSecret });
      if (participant) reconnectingWithSecret = true;
    }

    if (!participant && participantId) {
      participant = await Participant.findOne({ _id: participantId, roomId: room._id });
    }

    if (!participant && realName) {
      const escaped = String(realName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      participant = await Participant.findOne({
        roomId: room._id,
        realName: new RegExp(`^${escaped}$`, 'i'),
      });
    }

    if (!participant) {
      return NextResponse.json(
        {
          error:
            'Only the 14 official detectives are authorized for this case. Please select your name from the official roster.',
        },
        { status: 400 }
      );
    }

    if (participant.joined && !reconnectingWithSecret) {
      return NextResponse.json(
        {
          error: `${participant.realName} has already checked in. Duplicate registration is blocked — ask the Host to reset check-in if switching devices.`,
        },
        { status: 409 }
      );
    }

    const cleanCodename = String(codename || '').trim();
    if (cleanCodename) {
      participant.codename = cleanCodename;
    } else if (!participant.codename) {
      participant.codename = `Agent ${participant.realName}`;
    }
    participant.joined = true;
    participant.online = true;
    await participant.save();

    const playerToken = signToken({
      role: 'player',
      roomCode: room.code,
      roomId: String(room._id),
      participantId: String(participant._id),
    });

    await broadcastRoomState(room);

    const state = await buildRoomState(room, {
      role: 'player',
      participantId: String(participant._id),
    });

    return NextResponse.json({
      playerToken,
      playerSecret: participant.playerSecret,
      participantId: String(participant._id),
      state,
    });
  } catch (err) {
    console.error('[Rooms] Join error:', err);
    return NextResponse.json({ error: 'Failed to join room.' }, { status: 500 });
  }
}
