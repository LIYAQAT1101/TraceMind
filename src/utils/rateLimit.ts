export const AI_SESSION_CAP = 25;
export const AI_COOLDOWN_SECONDS = 3;
export const AI_CALLS_STORAGE_KEY = 'tracemind_ai_calls_v1';

export interface SessionQuotaState {
  used: number;
  cap: number;
  remaining: number;
  limitReached: boolean;
}

export function getQuotaState(usedRaw: number, cap = AI_SESSION_CAP): SessionQuotaState {
  const used = Number.isFinite(usedRaw) && usedRaw > 0 ? Math.min(cap, Math.floor(usedRaw)) : 0;
  const remaining = Math.max(0, cap - used);
  return {
    used,
    cap,
    remaining,
    limitReached: remaining <= 0,
  };
}

export function readSessionAiCalls(): number {
  try {
    const raw = sessionStorage.getItem(AI_CALLS_STORAGE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

export function writeSessionAiCalls(count: number): void {
  try {
    sessionStorage.setItem(AI_CALLS_STORAGE_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // ignore storage failures
  }
}

export function computeCooldownRemainingMs(
  lastCallAtMs: number | null,
  nowMs: number,
  cooldownSeconds = AI_COOLDOWN_SECONDS,
): number {
  if (!lastCallAtMs) return 0;
  const elapsed = nowMs - lastCallAtMs;
  const total = cooldownSeconds * 1000;
  return Math.max(0, total - elapsed);
}

export const SESSION_CAP_MESSAGE =
  'You have reached the 25 AI check limit for this browser session. Export your progress JSON from the Impact tab or refresh later to continue.';
