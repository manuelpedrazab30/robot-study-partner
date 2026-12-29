import type { Puzzle, Theme } from './puzzle';

/** Repaso espaciado (Leitner): caja 0..4 y cuándo vuelve a salir. */
export interface Card { box: number; due: number }
export interface Progress {
  seen: Record<string, 1>;
  review: Record<string, Card>;
  solved: number;
  failed: number;
  streak: number;
  lastDay: string;
}

export const emptyProgress: Progress = { seen: {}, review: {}, solved: 0, failed: 0, streak: 0, lastDay: '' };

const DAY = 86_400_000;
export const INTERVALS = [10 * 60_000, DAY, 3 * DAY, 7 * DAY, 21 * DAY];

const previousDay = (day: string): string => {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

export function record(p: Progress, id: string, clean: boolean, now: number, day: string): Progress {
  const review = { ...p.review };
  const card = review[id];
  if (!clean) review[id] = { box: 0, due: now + INTERVALS[0] };
  else if (card) {
    const box = card.box + 1;
    if (box >= INTERVALS.length) delete review[id];
    else review[id] = { box, due: now + INTERVALS[box] };
  }
  const streak = p.lastDay === day ? p.streak : p.lastDay === previousDay(day) ? p.streak + 1 : 1;
  return {
    seen: { ...p.seen, [id]: 1 }, review, streak, lastDay: day,
    solved: p.solved + (clean ? 1 : 0), failed: p.failed + (clean ? 0 : 1),
  };
}

/** Racha vigente hoy (se pierde si ayer no hubo puzzles). */
export const currentStreak = (p: Progress, day: string): number =>
  p.lastDay === day || p.lastDay === previousDay(day) ? p.streak : 0;

export const duePuzzles = (all: Puzzle[], p: Progress, now: number): Puzzle[] =>
  all.filter((x) => p.review[x.id] && p.review[x.id].due <= now);

/** Primero los no vistos (del más fácil al más difícil); si no quedan, al azar. */
export function pick(all: Puzzle[], p: Progress, theme: Theme, exclude: Set<string>, random = Math.random): Puzzle | undefined {
  const pool = all.filter((x) => x.theme === theme && !exclude.has(x.id));
  const fresh = pool.filter((x) => !p.seen[x.id]).sort((a, b) => a.rating - b.rating);
  return fresh[0] ?? pool[Math.floor(random() * pool.length)];
}

export function routine(all: Puzzle[], p: Progress, now: number): { stage: string; puzzle: Puzzle }[] {
  const themes: Theme[] = ['hanging', 'fork', 'pin', 'backrank'];
  const theme = themes[Math.floor(now / DAY) % themes.length];
  const used = new Set<string>();
  const out: { stage: string; puzzle: Puzzle }[] = [];
  const add = (stage: string, puzzle?: Puzzle) => {
    if (puzzle && !used.has(puzzle.id)) { used.add(puzzle.id); out.push({ stage, puzzle }); }
  };
  for (let i = 0; i < 5; i++) add('Calentamiento', pick(all, p, 'mate1', used));
  for (let i = 0; i < 8; i++) add('Tema del día', pick(all, p, theme, used));
  duePuzzles(all, p, now).slice(0, 5).forEach((x) => add('Repaso', x));
  return out;
}
