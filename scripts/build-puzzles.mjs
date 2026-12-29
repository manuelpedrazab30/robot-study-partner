// Filtra la base de puzzles de Lichess (CC0) a public/puzzles.json
// Uso: npm run puzzles -- data/lichess_db_puzzle.csv.zst
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createZstdDecompress } from 'node:zlib';

const file = process.argv[2];
if (!file) throw new Error('Falta la ruta del archivo .csv.zst');

const PER_THEME = 400;
// El orden importa: un puzzle cae en el primer tema que cumpla.
const THEMES = [['backRankMate', 'backrank'], ['mateIn1', 'mate1'], ['hangingPiece', 'hanging'], ['fork', 'fork'], ['pin', 'pin']];
const found = Object.fromEntries(THEMES.map(([, t]) => [t, []]));

const input = createReadStream(file);
const lines = createInterface({ input: file.endsWith('.zst') ? input.pipe(createZstdDecompress()) : input, crlfDelay: Infinity });
for await (const line of lines) {
  const [id, fen, moves, rating, , popularity, plays, themes] = line.split(',');
  const r = Number(rating);
  if (!(r >= 400 && r <= 1000 && Number(popularity) >= 85 && Number(plays) >= 500)) continue;
  const tags = themes.split(' ');
  const theme = THEMES.find(([tag, t]) => tags.includes(tag) && found[t].length < PER_THEME)?.[1];
  if (theme) found[theme].push({ id, fen, moves, rating: r, theme });
  if (Object.values(found).every((list) => list.length >= PER_THEME)) break;
}

const all = Object.values(found).flat().sort((a, b) => a.rating - b.rating);
writeFileSync('public/puzzles.json', JSON.stringify(all));
console.log(Object.fromEntries(Object.entries(found).map(([t, l]) => [t, l.length])), 'total', all.length);
