import { memory, math } from "./brain.ts";
import { hex, havannah, chinese } from "./axial.ts";
import { originals } from "./islands.ts";
import { move, type State, type Game } from "./base.ts";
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
};
export type Id = keyof typeof games;
const cache = new Map<string, number>();
function solve(s: State): number {
  if (s.winner) return s.winner === -1 ? 0 : -1;
  const key = s.b.join("");
  if (!cache.has(key))
    cache.set(
      key,
      Math.max(...tic.moves(s).map((i) => -solve(move(tic, s, i)))),
    );
  return cache.get(key)!;
}
export function choose(g: Game, state: State, rng = Math.random) {
  const s =
    g === sea
      ? {
          ...state,
          b: [],
          fleets: [],
          shots: state.shots.map((a, i) => (i === state.turn - 1 ? a : [])),
        }
      : state;
  let best = -Infinity,
    choice = -1;
  for (const i of g.moves(s)) {
    const value =
      (g === tic ? -solve(move(g, s, i)) : (g.weight?.(s, i) ?? 0)) +
      rng() * 0.1;
    if (value > best) {
      best = value;
      choice = i;
    }
  }
  return choice;
}
