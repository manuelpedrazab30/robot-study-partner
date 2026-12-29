export type Phase = 'focus' | 'break';
export interface Preset { focusMin: number; breakMin: number }
export interface TimerState {
  status: 'idle' | 'running' | 'paused';
  phase: Phase;
  endsAt: number;
  remainingMs: number;
  totalMs: number;
}

export const idle: TimerState = { status: 'idle', phase: 'focus', endsAt: 0, remainingMs: 0, totalMs: 0 };

export function start(phase: Phase, preset: Preset, now: number): TimerState {
  const totalMs = (phase === 'focus' ? preset.focusMin : preset.breakMin) * 60_000;
  return { status: 'running', phase, totalMs, remainingMs: totalMs, endsAt: now + totalMs };
}

export const remaining = (t: TimerState, now: number): number =>
  t.status === 'running' ? Math.max(0, t.endsAt - now) : t.remainingMs;

export const pause = (t: TimerState, now: number): TimerState =>
  t.status === 'running' ? { ...t, status: 'paused', remainingMs: remaining(t, now) } : t;

export const resume = (t: TimerState, now: number): TimerState =>
  t.status === 'paused' ? { ...t, status: 'running', endsAt: now + t.remainingMs } : t;

/** Avanza el timer. `finished` es la fase que acaba de terminar, si alguna. */
export function tick(t: TimerState, preset: Preset, now: number): { state: TimerState; finished?: Phase } {
  if (t.status !== 'running' || now < t.endsAt) return { state: t };
  // El descanso arranca desde ahora: si la app estuvo cerrada, no se pierde.
  return t.phase === 'focus'
    ? { state: start('break', preset, now), finished: 'focus' }
    : { state: idle, finished: 'break' };
}

export function format(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
