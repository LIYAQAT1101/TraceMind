import { useCallback, useEffect, useState } from 'react';
import {
  AI_COOLDOWN_SECONDS,
  AI_SESSION_CAP,
  computeCooldownRemainingMs,
  getQuotaState,
  readSessionAiCalls,
  SESSION_CAP_MESSAGE,
  writeSessionAiCalls,
} from '../utils/rateLimit';

export function useAiGuard() {
  const [callsUsed, setCallsUsed] = useState<number>(() => readSessionAiCalls());
  const [lastCallAt, setLastCallAt] = useState<number | null>(null);
  const [cooldownSecondsLeft, setCooldownSecondsLeft] = useState(0);

  useEffect(() => {
    if (!lastCallAt) {
      setCooldownSecondsLeft(0);
      return;
    }

    const tick = () => {
      const remainingMs = computeCooldownRemainingMs(lastCallAt, Date.now(), AI_COOLDOWN_SECONDS);
      const sec = Math.ceil(remainingMs / 1000);
      setCooldownSecondsLeft(sec);
      if (remainingMs <= 0) {
        setLastCallAt(null);
      }
    };

    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [lastCallAt]);

  const quota = getQuotaState(callsUsed, AI_SESSION_CAP);
  const isCoolingDown = cooldownSecondsLeft > 0;
  const blocked = quota.limitReached || isCoolingDown;

  const startCooldown = useCallback(() => {
    setLastCallAt(Date.now());
  }, []);

  const consumeCall = useCallback(() => {
    setCallsUsed((prev) => {
      const next = prev + 1;
      writeSessionAiCalls(next);
      return next;
    });
    setLastCallAt(Date.now());
  }, []);

  const refundCall = useCallback(() => {
    setCallsUsed((prev) => {
      const next = Math.max(0, prev - 1);
      writeSessionAiCalls(next);
      return next;
    });
  }, []);

  const getBlockReason = useCallback((): string | null => {
    if (quota.limitReached) return SESSION_CAP_MESSAGE;
    if (cooldownSecondsLeft > 0) {
      return `Please wait ${cooldownSecondsLeft}s before sending another request.`;
    }
    return null;
  }, [quota.limitReached, cooldownSecondsLeft]);

  return {
    quota,
    cooldownSecondsLeft,
    isCoolingDown,
    blocked,
    startCooldown,
    consumeCall,
    refundCall,
    getBlockReason,
  };
}
