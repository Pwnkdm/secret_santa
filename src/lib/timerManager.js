import { Room } from './models/Room.js';
import { buildRoomState } from './stateSerializer.js';

const activeTimers = (globalThis.__sf26Timers ??= new Map());

export function getIO() {
  return globalThis.__sf26IO || null;
}

export function clearRoomTimer(roomCode) {
  const code = roomCode.toUpperCase();
  const existing = activeTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    activeTimers.delete(code);
  }
}

export async function broadcastRoomState(room, ioOverride = null) {
  const io = ioOverride || getIO();
  if (!io) return;

  const code = room.code.toUpperCase();
  const [hostState, projectorState] = await Promise.all([
    buildRoomState(room, { role: 'host' }),
    buildRoomState(room, { role: 'projector' }),
  ]);

  io.to(`room:${code}:host`).emit('room:state', hostState);
  io.to(`room:${code}:projector`).emit('room:state', projectorState);

  const playerRoom = io.sockets.adapter.rooms.get(`room:${code}:players`);
  if (playerRoom) {
    for (const socketId of playerRoom) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock && sock.data?.participantId) {
        const playerState = await buildRoomState(room, {
          role: 'player',
          participantId: sock.data.participantId,
        });
        sock.emit('room:state', playerState);
      }
    }
  }
}

export function scheduleRoomTimer(room, ioOverride = null) {
  const io = ioOverride || getIO();
  const code = room.code.toUpperCase();
  clearRoomTimer(code);

  const { phase, timerEndsAt, countdownEndsAt } = room.gameState || {};
  const targetAt = phase === 'countdown' ? countdownEndsAt : phase === 'active' ? timerEndsAt : null;

  if (!targetAt) return;

  const delayMs = Math.max(0, targetAt - Date.now());
  const timer = setTimeout(async () => {
    try {
      activeTimers.delete(code);
      const freshRoom = await Room.findOne({ code });
      if (!freshRoom) return;

      if (freshRoom.gameState.phase === 'countdown') {
        if (freshRoom.currentGame === 1) {
          freshRoom.gameState.phase = 'completed';
          freshRoom.gameState.countdownEndsAt = null;
          freshRoom.status = 'active';
        } else if (freshRoom.currentGame === 6) {
          freshRoom.gameState.phase = 'revealing';
          freshRoom.gameState.finalStage = 'revealing';
          freshRoom.gameState.countdownEndsAt = null;
        }
        await freshRoom.save();
        await broadcastRoomState(freshRoom, io);
        io?.to(`room:${code}`).emit('room:event', { type: 'countdown_finished', game: freshRoom.currentGame });
      } else if (freshRoom.gameState.phase === 'active') {
        freshRoom.gameState.phase = 'locked';
        freshRoom.gameState.timerEndsAt = null;
        await freshRoom.save();
        await broadcastRoomState(freshRoom, io);
        io?.to(`room:${code}`).emit('room:event', { type: 'timer_expired', game: freshRoom.currentGame });
      }
    } catch (err) {
      console.error(`[Timer] Error expiring timer for ${code}:`, err);
    }
  }, delayMs);

  activeTimers.set(code, timer);
}

export async function rehydrateActiveTimers(io) {
  const rooms = await Room.find({
    'gameState.phase': { $in: ['active', 'countdown'] },
  });
  for (const room of rooms) {
    scheduleRoomTimer(room, io);
  }
}
