import { Chess } from 'chess.js';

export type Theme = 'mate1' | 'hanging' | 'fork' | 'pin' | 'backrank';
export interface Puzzle { id: string; fen: string; moves: string; rating: number; theme: Theme }

export const THEME_NAMES: Record<Theme, string> = {
  mate1: 'Mate en 1', hanging: 'Pieza colgada', fork: 'Horquilla', pin: 'Clavada', backrank: 'Mate de pasillo',
};

export const parseUci = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/**
 * Formato Lichess: el FEN es anterior a la jugada del rival. moves[0] la hace
 * el rival y la solución empieza en moves[1].
 */
export class PuzzleRun {
  private chess: Chess;
  private line: string[];
  private step = 1;
  done = false;

  constructor(readonly puzzle: Puzzle) {
    this.chess = new Chess(puzzle.fen);
    this.line = puzzle.moves.split(' ');
  }

  get fen(): string { return this.chess.fen(); }
  get turn(): 'w' | 'b' { return this.chess.turn(); }
  get expected(): string { return this.line[this.step]; }

  opening(): string {
    this.chess.move(parseUci(this.line[0]));
    return this.line[0];
  }

  /** Devuelve si la jugada es correcta y, si la hay, la respuesta del rival. */
  play(from: string, to: string): { ok: boolean; reply?: string } {
    if (this.done) return { ok: false };
    const want = parseUci(this.expected);
    const promotion = from === want.from && to === want.to ? want.promotion : 'q';
    const probe = new Chess(this.chess.fen());
    try {
      probe.move({ from, to, promotion });
    } catch {
      return { ok: false };
    }
    const exact = from === want.from && to === want.to;
    // Cualquier jaque mate vale, igual que en Lichess.
    if (!exact && !probe.isCheckmate()) return { ok: false };
    this.chess = probe;
    this.step++;
    const reply = probe.isCheckmate() ? undefined : this.line[this.step];
    if (reply) {
      this.chess.move(parseUci(reply));
      this.step++;
    }
    this.done = probe.isCheckmate() || this.step >= this.line.length;
    return { ok: true, reply };
  }
}
