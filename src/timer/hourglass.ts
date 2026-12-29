/** Reloj de arena en pixel art: la arena baja según avanza el timer. */
export const WIDTH = 17;
export const HEIGHT = 24;
const MID = (WIDTH - 1) / 2;
// Media anchura del interior en cada fila de la mitad de arriba; la de abajo es su espejo.
const HALF = [6, 6, 6, 6, 5, 4, 3, 2, 1, 0];
const ROWS = [...HALF, ...[...HALF].reverse()]; // filas 2..21

type Cell = [x: number, y: number];

const cells = (rows: number[], top: number): Cell[] =>
  rows.flatMap((h, i) => Array.from({ length: 2 * h + 1 }, (_, k): Cell => [MID - h + k, top + i]));

const fromCenter = (a: Cell, b: Cell) => Math.abs(a[0] - MID) - Math.abs(b[0] - MID);
// Arriba se vacía desde la superficie y por el centro; abajo se llena desde el fondo formando un montículo.
const DRAIN = cells(HALF, 2).sort((a, b) => a[1] - b[1] || fromCenter(a, b));
const FILL = cells([...HALF].reverse(), 12).sort((a, b) => b[1] - Math.abs(b[0] - MID) - (a[1] - Math.abs(a[0] - MID)) || fromCenter(a, b));

export const CAPACITY = DRAIN.length;

export function sand(progress: number): { top: Cell[]; bottom: Cell[] } {
  const moved = Math.round(Math.min(1, Math.max(0, progress)) * CAPACITY);
  return { top: DRAIN.slice(moved), bottom: FILL.slice(0, moved) };
}

export function drawHourglass(canvas: HTMLCanvasElement, progress: number, frame: number, flowing: boolean): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const paint = (color: string, x: number, y: number, w = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, 1);
  };
  const styles = getComputedStyle(canvas);
  const glass = styles.getPropertyValue('--ink').trim();
  const grain = styles.getPropertyValue('--accent').trim();

  for (const y of [0, 1, 22, 23]) paint(glass, 0, y, WIDTH);
  ROWS.forEach((h, i) => {
    paint(glass, MID - h - 1, i + 2);
    paint(glass, MID + h + 1, i + 2);
  });

  const { top, bottom } = sand(progress);
  for (const [x, y] of [...top, ...bottom]) paint(grain, x, y);

  if (!flowing || progress >= 1) return;
  const filled = new Set(bottom.map(([x, y]) => `${x},${y}`));
  for (let y = 11; y < 22 && !filled.has(`${MID},${y}`); y++) {
    if ((y - frame) % 3 !== 0) paint(grain, MID, y);
  }
}
