import { NextResponse } from 'next/server';
import { parse } from 'csv-parse/sync';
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

    const { csvText } = await request.json().catch(() => ({}));
    if (!csvText || !String(csvText).trim()) {
      return NextResponse.json({ error: 'CSV content is empty.' }, { status: 400 });
    }

    const records = parse(String(csvText), { skip_empty_lines: true, trim: true });
    if (!records.length) {
      return NextResponse.json({ error: 'No rows found in CSV.' }, { status: 400 });
    }

    const participants = await Participant.find({ roomId: room._id }).lean();
    const byName = new Map(participants.map((p) => [p.realName.toLowerCase().trim(), p]));

    let startIdx = 0;
    const firstRow = records[0].map((c) => c.toLowerCase());
    if (
      firstRow[0]?.includes('santa') ||
      firstRow[0]?.includes('giver') ||
      firstRow[1]?.includes('recipient') ||
      firstRow[1]?.includes('receiver')
    ) {
      startIdx = 1;
    }

    const pairs = [];
    const errors = [];
    const recipientsSeen = new Set();
    const santasSeen = new Set();

    for (let i = startIdx; i < records.length; i++) {
      const row = records[i];
      if (row.length < 2) {
        errors.push(`Row ${i + 1}: expected 2 columns (santa, recipient).`);
        continue;
      }
      const santaName = row[0].trim();
      const recipientName = row[1].trim();
      const santa = byName.get(santaName.toLowerCase());
      const recipient = byName.get(recipientName.toLowerCase());

      if (!santa) errors.push(`Row ${i + 1}: Santa "${santaName}" not found in official roster.`);
      if (!recipient) errors.push(`Row ${i + 1}: Recipient "${recipientName}" not found in official roster.`);
      if (santa && recipient) {
        if (String(santa._id) === String(recipient._id)) {
          errors.push(`Row ${i + 1}: "${santaName}" cannot be assigned to themselves.`);
        } else if (recipientsSeen.has(String(recipient._id))) {
          errors.push(`Row ${i + 1}: Recipient "${recipientName}" appears more than once.`);
        } else if (santasSeen.has(String(santa._id))) {
          errors.push(`Row ${i + 1}: Santa "${santaName}" is assigned to more than one recipient.`);
        } else {
          recipientsSeen.add(String(recipient._id));
          santasSeen.add(String(santa._id));
          pairs.push({
            santaParticipantId: santa._id,
            recipientParticipantId: recipient._id,
          });
        }
      }
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: errors.join(' ') }, { status: 400 });
    }

    await SecretAssignment.deleteMany({ roomId: room._id });
    await SecretAssignment.insertMany(
      pairs.map((p, idx) => ({
        roomId: room._id,
        santaParticipantId: p.santaParticipantId,
        recipientParticipantId: p.recipientParticipantId,
        revealOrder: idx,
        revealed: false,
      }))
    );

    await broadcastRoomState(room);
    const state = await buildRoomState(room, { role: 'host' });
    return NextResponse.json({ state, importedCount: pairs.length });
  } catch (err) {
    console.error('[Host] CSV import error:', err);
    return NextResponse.json({ error: `CSV parse error: ${err.message}` }, { status: 400 });
  }
}
