import { connectDB } from './db.js';
import { Room } from './models/Room.js';
import { Participant } from './models/Participant.js';
import { verifyToken } from './auth.js';
import { buildRoomState } from './stateSerializer.js';
import { broadcastRoomState } from './timerManager.js';

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('room:subscribe', async ({ roomCode, role = 'projector', token = null }) => {
      try {
        await connectDB();
        const code = String(roomCode || '').toUpperCase().trim();
        if (!code) return;

        const room = await Room.findOne({ code });
        if (!room) {
          socket.emit('room:error', { error: 'Case room not found.' });
          return;
        }

        for (const r of socket.rooms) {
          if (r !== socket.id) socket.leave(r);
        }

        let verifiedRole = 'projector';
        let participantId = null;

        if (token && (role === 'host' || role === 'player')) {
          try {
            const decoded = verifyToken(token);
            if (decoded.roomCode === code) {
              if (decoded.role === 'host' && role === 'host') {
                verifiedRole = 'host';
              } else if (decoded.role === 'player' && role === 'player') {
                verifiedRole = 'player';
                participantId = decoded.participantId;
              }
            }
          } catch {
            verifiedRole = 'projector';
          }
        }

        socket.data = { roomCode: code, role: verifiedRole, participantId };
        socket.join(`room:${code}`);

        if (verifiedRole === 'host') {
          socket.join(`room:${code}:host`);
        } else if (verifiedRole === 'player' && participantId) {
          socket.join(`room:${code}:players`);
          await Participant.updateOne({ _id: participantId }, { $set: { online: true, joined: true } });
          await broadcastRoomState(room, io);
        } else {
          socket.join(`room:${code}:projector`);
        }

        const state = await buildRoomState(room, { role: verifiedRole, participantId });
        socket.emit('room:state', state);
      } catch (err) {
        console.error('[Socket] Subscribe error:', err);
        socket.emit('room:error', { error: 'Subscription failed.' });
      }
    });

    socket.on('disconnect', async () => {
      try {
        const { roomCode, role, participantId } = socket.data || {};
        if (role === 'player' && participantId && roomCode) {
          await connectDB();
          const playerRoom = io.sockets.adapter.rooms.get(`room:${roomCode}:players`);
          let stillConnected = false;
          if (playerRoom) {
            for (const sid of playerRoom) {
              const s = io.sockets.sockets.get(sid);
              if (s && s.id !== socket.id && s.data?.participantId === participantId) {
                stillConnected = true;
                break;
              }
            }
          }
          if (!stillConnected) {
            await Participant.updateOne({ _id: participantId }, { $set: { online: false } });
            const room = await Room.findOne({ code: roomCode });
            if (room) await broadcastRoomState(room, io);
          }
        }
      } catch (err) {
        console.error('[Socket] Disconnect cleanup error:', err);
      }
    });
  });
}
