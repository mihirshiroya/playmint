export type State = {
  chess?: import("./chess.ts").ChessState;
  deck?: number[];
  open?: number[];
  known?: number[];
  quiz?: { seed: number; round: number };
  b: number[];
  turn: number;
  n: number;
  winner: number;
  last: number;
  message: string;
  extra: number[];
  target: number;
  history: string[];
  die?: { seat: number; value: number };
  roll: number;
  streak: number;
  fleets: number[][];
  shots: number[][];
};
export type Game = {
  title: string;
  w: number;
  h: number;
  help: string;
  multi?: boolean;
  resign?: (s: State) => State;
  setup?: (s: State, random: () => number) => void;
  moves: (s: State) => number[];
  play: (s: State, i: number, rng: () => number) => void;
  weight?: (s: State, i: number) => number;
};
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const blank = (n: number) => Array<number>(n).fill(0);
export function start(g: Game, n = 2, rng = Math.random) {
  const s: State = {
    b: blank(g.w * g.h),
    turn: 1,
    n: g.multi ? n : 2,
    winner: 0,
    last: -1,
    message: "",
    extra: [],
    target: -1,
    history: [],
    roll: 0,
    streak: 0,
    fleets: [],
    shots: [],
  };
  g.setup?.(s, rng);
  return s;
}
// A resignation is a match action, never a candidate for the computer.
export const RESIGN = -2;
export function move(g: Game, s: State, i: number, rng = Math.random) {
  if (s.winner) return s;
  if (i === RESIGN && g.resign) return g.resign(s);
  if (!g.moves(s).includes(i)) return s;
  const next = {
    ...s,
    b: s.b.slice(),
    extra: s.extra.slice(),
    last: i,
    message: "",
  };
  g.play(next, i, rng);
  return next;
}
export function advance(s: State) {
  s.turn = (s.turn % s.n) + 1;
}
export function score(s: State, values: number[]) {
  const max = Math.max(...values);
  s.winner =
    values.indexOf(max) === values.lastIndexOf(max)
      ? values.indexOf(max) + 1
      : -1;
  s.message = "Score  " + values.join("  •  ");
}
export const dirs = [
  [-1, 0],
  [0, -1],
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
export function step(i: number, w: number, h: number, x: number, y: number) {
  const a = (i % w) + x,
    b = Math.floor(i / w) + y;
  return a < 0 || a >= w || b < 0 || b >= h ? -1 : b * w + a;
}
