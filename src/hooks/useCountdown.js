import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/sound';

export function useCountdown(room, { playTicks = false } = {}) {
  const [remainingSec, setRemainingSec] = useState(0);
  const lastTickSecRef = useRef(null);

  const serverNow = room?.serverNow;
  const gameState = room?.gameState;
  const status = room?.status;

  // Compute server clock offset
  const offsetRef = useRef(0);
  useEffect(() => {
    if (serverNow) {
      offsetRef.current = serverNow - Date.now();
    }
  }, [serverNow]);

  useEffect(() => {
    const phase = gameState?.phase;
    const targetMs =
      phase === 'countdown'
        ? gameState?.countdownEndsAt
        : phase === 'active'
          ? gameState?.timerEndsAt
          : null;

    if (status === 'paused' && gameState?.pausedRemainingMs != null) {
      setRemainingSec(Math.ceil(gameState.pausedRemainingMs / 1000));
      return;
    }

    if (!targetMs) {
      setRemainingSec(0);
      lastTickSecRef.current = null;
      return;
    }

    const update = () => {
      const approxServerNow = Date.now() + offsetRef.current;
      const diffMs = Math.max(0, targetMs - approxServerNow);
      const sec = Math.ceil(diffMs / 1000);
      setRemainingSec(sec);

      if (playTicks && sec > 0 && sec !== lastTickSecRef.current) {
        lastTickSecRef.current = sec;
        if (phase === 'countdown' || sec <= 10) {
          soundEngine.tick(sec <= 5);
        }
      }
    };

    update();
    const id = setInterval(update, 200);
    return () => clearInterval(id);
  }, [
    gameState?.phase,
    gameState?.timerEndsAt,
    gameState?.countdownEndsAt,
    gameState?.pausedRemainingMs,
    status,
    playTicks,
  ]);

  const totalSec = gameState?.timerDuration || 30;
  const progress = totalSec > 0 ? Math.min(1, Math.max(0, remainingSec / totalSec)) : 0;

  return { remainingSec, totalSec, progress };
}
