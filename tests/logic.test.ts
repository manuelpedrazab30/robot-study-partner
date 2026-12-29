import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import puzzles from '../public/puzzles.json';
import { complete, isDue, schedule } from '../src/body/reminders';
import { currentStreak, emptyProgress, INTERVALS, pick, record, routine } from '../src/chess/progress';
import { parseUci, type Puzzle, PuzzleRun } from '../src/chess/puzzle';
import { CAPACITY, sand } from '../src/timer/hourglass';
import { format, idle, pause, remaining, resume, start, tick } from '../src/timer/timer';

const preset = { focusMin: 25, breakMin: 5 };
const all = puzzles as Puzzle[];

describe('timer', () => {
  it('usa la hora real y pasa a descanso', () => {
    const t = start('focus', preset, 0);
    expect(remaining(t, 60_000)).toBe(24 * 60_000);
    const r = tick(t, preset, 40 * 60_000);
    expect(r.finished).toBe('focus');
    expect(r.state.phase).toBe('break');
    expect(tick(r.state, preset, r.state.endsAt).state).toEqual(idle);
  });
  it('pausa y reanuda sin perder tiempo', () => {
    const p = pause(start('focus', preset, 0), 60_000);
    const r = resume(p, 600_000);
    expect(remaining(r, 600_000)).toBe(24 * 60_000);
    expect(format(remaining(r, 600_000))).toBe('24:00');
  });
});

describe('recordatorios', () => {
  it('avisa a tiempo y cuenta lo hecho por día', () => {
    let r = schedule({ nextAt: 0, day: 'a', done: 3, index: 0 }, 20, 0);
    expect(isDue(r, 19 * 60_000)).toBe(false);
    expect(isDue(r, 20 * 60_000)).toBe(true);
    r = complete(r, 20, 0, 'b');
    expect(r.done).toBe(1);
    expect(r.index).toBe(1);
  });
});

describe('puzzles', () => {
  it.each(all)('$id tiene jugadas legales', (p) => {
    const chess = new Chess(p.fen);
    p.moves.split(' ').forEach((m) => chess.move(parseUci(m)));
    if (p.theme === 'mate1' || p.theme === 'backrank') expect(chess.isCheckmate()).toBe(true);
  });
  it.each(all)('$id se resuelve con su línea', (p) => {
    const run = new PuzzleRun(p);
    run.opening();
    while (!run.done) {
      const { from, to } = parseUci(run.expected);
      expect(run.play(from, to).ok).toBe(true);
    }
  });
  it('rechaza una jugada equivocada', () => {
    const run = new PuzzleRun(all[0]);
    run.opening();
    expect(run.play('a2', 'a3').ok).toBe(false);
    expect(run.done).toBe(false);
  });
});

describe('progreso', () => {
  it('los fallados vuelven y suben de caja al acertar', () => {
    let p = record(emptyProgress, 'x', false, 0, '2026-12-29');
    expect(p.review.x).toEqual({ box: 0, due: INTERVALS[0] });
    p = record(p, 'x', true, 0, '2026-12-30');
    expect(p.review.x.box).toBe(1);
    expect(p.streak).toBe(2);
    expect(currentStreak(p, '2027-01-02')).toBe(0);
  });
  it('da primero los no vistos y arma la rutina sin repetir', () => {
    const first = pick(all, emptyProgress, 'mate1', new Set())!;
    expect(first.rating).toBe(Math.min(...all.filter((p) => p.theme === 'mate1').map((p) => p.rating)));
    const ids = routine(all, emptyProgress, 0).map((x) => x.puzzle.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('reloj de arena', () => {
  it('no pierde ni inventa arena', () => {
    for (const p of [-1, 0, 0.25, 0.5, 0.99, 1, 2]) {
      const { top, bottom } = sand(p);
      expect(top.length + bottom.length).toBe(CAPACITY);
    }
    expect(sand(0).bottom).toHaveLength(0);
    expect(sand(1).top).toHaveLength(0);
  });
});
