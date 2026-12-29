import { BORDER_TYPE, Chessboard, COLOR, INPUT_EVENT_TYPE } from 'cm-chessboard/src/Chessboard.js';
import { MARKER_TYPE, Markers } from 'cm-chessboard/src/extensions/markers/Markers.js';
import 'cm-chessboard/assets/chessboard.css';
import 'cm-chessboard/assets/extensions/markers/markers.css';
import { load, save, dayKey } from '../store';
import { currentStreak, duePuzzles, emptyProgress, pick, record, routine, type Progress } from './progress';
import { parseUci, type Puzzle, PuzzleRun, THEME_NAMES, type Theme } from './puzzle';

type Next = () => { stage: string; puzzle: Puzzle } | undefined;

export function createChess(onSolved: () => void, onExit: () => void) {
  const $ = (id: string) => document.getElementById(id)!;
  let all: Puzzle[] = [];
  let progress = load<Progress>('chess', emptyProgress);
  let board: any;
  let run: PuzzleRun | null = null;
  let next: Next = () => undefined;
  let clean = true;
  let token = 0;
  const later = (ms: number, fn: () => void) => {
    const mine = token;
    setTimeout(() => mine === token && fn(), ms);
  };

  const controls = (solving: boolean, solved = false) => {
    $('chess-menu').hidden = solving;
    $('chess-habit').hidden = !solving;
    $('hint').hidden = !solving || solved;
    $('next').hidden = !solved;
  };

  function menu(message = 'Elige qué entrenar') {
    token++;
    run = null;
    board?.disableMoveInput();
    board?.removeMarkers?.();
    const now = Date.now();
    const due = duePuzzles(all, progress, now).length;
    $('chess-title').textContent = `Días seguidos: ${currentStreak(progress, dayKey(now))} · Resueltos: ${progress.solved}`;
    $('chess-status').textContent = message;
    const button = (label: string, start: () => Next, primary = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (primary) b.className = 'primary';
      b.onclick = () => { next = start(); advance(); };
      return b;
    };
    const themes = (Object.keys(THEME_NAMES) as Theme[]).filter((t) => all.some((p) => p.theme === t));
    $('chess-menu').replaceChildren(
      button('Rutina del día', () => {
        const list = routine(all, progress, Date.now());
        return () => list.shift();
      }, true),
      button(`Repaso (${due})`, () => {
        const list = duePuzzles(all, progress, Date.now());
        return () => { const puzzle = list.shift(); return puzzle && { stage: 'Repaso', puzzle }; };
      }),
      ...themes.map((theme) => button(THEME_NAMES[theme], () => {
        const used = new Set<string>();
        return () => {
          if (all.filter((p) => p.theme === theme).every((p) => used.has(p.id))) used.clear();
          const puzzle = pick(all, progress, theme, used);
          if (puzzle) used.add(puzzle.id);
          return puzzle && { stage: THEME_NAMES[theme], puzzle };
        };
      })),
    );
    controls(false);
  }

  function advance() {
    const item = next();
    if (!item) return menu('Listo por ahora. ¡Buen trabajo!');
    token++;
    run = new PuzzleRun(item.puzzle);
    clean = true;
    const color = run.turn === 'w' ? COLOR.black : COLOR.white;
    board.disableMoveInput();
    board.removeMarkers();
    void board.setOrientation(color);
    void board.setPosition(run.fen);
    $('chess-title').textContent = `${item.stage} · ${item.puzzle.rating}`;
    $('chess-status').textContent = color === COLOR.white ? 'Juegan las blancas' : 'Juegan las negras';
    controls(true);
    later(600, () => {
      run!.opening();
      void board.setPosition(run!.fen, true);
      listen(color);
    });
  }

  function listen(color: string) {
    board.enableMoveInput((event: any) => {
      if (event.type === INPUT_EVENT_TYPE.moveInputStarted) return !!run && !run.done;
      if (event.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
      const current = run!;
      const result = current.play(event.squareFrom, event.squareTo);
      board.removeMarkers();
      if (!result.ok) {
        clean = false;
        $('chess-status').textContent = 'No es esa. Mira otra vez.';
        return false;
      }
      board.disableMoveInput();
      later(250, () => {
        void board.setPosition(current.fen, true);
        if (current.done) return finish(current.puzzle);
        $('chess-status').textContent = 'Bien. Sigue.';
        listen(color);
      });
      return true;
    }, color);
  }

  function finish(puzzle: Puzzle) {
    const now = Date.now();
    progress = record(progress, puzzle.id, clean, now, dayKey(now));
    save('chess', progress);
    $('chess-status').textContent = clean ? '¡Correcto!' : 'Resuelto. Lo repasamos luego.';
    controls(true, true);
    onSolved();
  }

  $('hint').onclick = () => {
    if (!run || run.done) return;
    clean = false;
    board.removeMarkers();
    board.addMarker(MARKER_TYPE.framePrimary, parseUci(run.expected).from);
  };
  $('next').onclick = advance;
  $('chess-back').onclick = () => (run ? menu() : onExit());

  return {
    async open() {
      board ??= new Chessboard($('board'), {
        assetsUrl: './cm/',
        style: { borderType: BORDER_TYPE.none, pieces: { file: 'pieces/standard.svg' }, animationDuration: 250 },
        extensions: [{ class: Markers, props: { autoMarkers: MARKER_TYPE.square } }],
      });
      if (!all.length) {
        try {
          all = await (await fetch('./puzzles.json')).json();
        } catch {
          $('chess-status').textContent = 'No pude cargar los puzzles.';
          return;
        }
      }
      menu();
    },
  };
}
