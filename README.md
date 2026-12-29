# Robot Study Partner

Pantalla de escritorio para un iPhone: cara animada, timer de foco, avisos de postura y puzzles de ajedrez.

    npm install
    npm run dev      # desarrollo
    npm test
    npm run build    # genera dist/

## Más puzzles
Descarga `lichess_db_puzzle.csv.zst` de https://database.lichess.org/#puzzles en `data/` y corre:

    npm run puzzles -- data/lichess_db_puzzle.csv.zst

`public/puzzles.json` trae 2.000 puzzles (400 por tema, rating 400-1000).

## Créditos
Puzzles: Lichess (CC0). Tablero: cm-chessboard (MIT). Piezas: Colin M.L. Burnett (CC BY-SA 3.0). Letra: Pixelify Sans y VT323 para los números (OFL).
