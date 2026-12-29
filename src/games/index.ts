import { chess } from "./chess.ts";
import { memory, math } from "./brain.ts";
import { hex, havannah, chinese } from "./axial.ts";
import { originals } from "./islands.ts";
import { tic, four, ultimate, gomoku } from "./lines.ts";
import { go, reversi, checkers } from "./strategy.ts";
import { dots, ludo, sea, snakes } from "./table.ts";
export const games = {
  hex,
  havannah,
  chinese,
  ...originals,
  tic,
  checkers,
  four,
  gomoku,
  reversi,
  go,
  sea,
  dots,
  ultimate,
  ludo,
  snakes,
  memory,
  math,
  chess,
};
export type Id = keyof typeof games;
export { choose, levels, type Difficulty } from "./ai.ts";
