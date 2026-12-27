import { advance, blank, range, step, type Game, type State } from "./base.ts";
function shape(b: number[], i: number, p: number, w: number, h: number) {
  return [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ].map(([x, y]) => {
    let n = 1;
    for (const d of [-1, 1]) {
      let j = i;
      while (b[(j = step(j, w, h, x * d, y * d))] === p) n++;
    }
    return n;
  });
}
function lines(
  title: string,
  w: number,
  h: number,
  k: number,
  gravity = false,
): Game {
  const power = (b: number[], i: number, p: number) =>
    Math.max(...shape(b, i, p, w, h));
  return {
    title,
    w,
    h,
    help:
      (gravity ? "Tap a column to drop a disc. " : "Tap an empty spot. ") +
      "Make " +
      k +
      " in a row across, down or diagonally.",
    moves: ({ b }) =>
      range(b.length).filter((i) => !b[i] && (!gravity || b[i + w] !== 0)),
    play(s, i) {
      s.b[i] = s.turn;
      if (power(s.b, i, s.turn) >= k) s.winner = s.turn;
      else if (!s.b.includes(0)) s.winner = -1;
      else advance(s);
    },
    weight({ b, turn }, i) {
      const a = power(b, i, turn),
        d = power(b, i, 3 - turn);
      return a >= k
        ? 10000
        : d >= k
          ? 5000
          : 10 ** a + 0.8 * 10 ** d - Math.abs((i % w) - w / 2 + 0.5);
    },
  };
}
export const tic = lines("Tic-Tac-Toe", 3, 3, 3);
export const four = lines("Four in a Row", 7, 6, 4, true);
export const gomoku = lines("Gomoku", 15, 15, 5);
export function block(i: number) {
  return Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
}
export function inner(i: number) {
  return (Math.floor(i / 9) % 3) * 3 + (i % 3);
}
function mini(b: number[], k: number) {
  return b.filter((_, i) => block(i) === k);
}
function won(b: number[], i: number, p: number) {
  return shape(b, i, p, 3, 3).includes(3);
}
export const ultimate: Game = {
  title: "Ultimate Tic-Tac-Toe",
  w: 9,
  h: 9,
  help: "Win three small boards in a line. Your square sends the next player to the matching board. A closed board gives free choice.",
  setup(s) {
    s.extra = blank(9);
  },
  moves: (s) =>
    range(81).filter(
      (i) =>
        !s.b[i] &&
        !s.extra[block(i)] &&
        (s.target < 0 || block(i) === s.target),
    ),
  play(s, i) {
    const k = block(i),
      j = inner(i);
    s.b[i] = s.turn;
    const cells = mini(s.b, k);
    if (won(cells, j, s.turn)) s.extra[k] = s.turn;
    else if (!cells.includes(0)) s.extra[k] = -1;
    if (won(s.extra, k, s.turn)) s.winner = s.turn;
    else if (!s.extra.includes(0)) s.winner = -1;
    else advance(s);
    s.target = s.extra[j] ? -1 : j;
  },
  weight(s, i) {
    const cells = mini(s.b, block(i));
    return won(cells, inner(i), s.turn)
      ? 100
      : won(cells, inner(i), 3 - s.turn)
        ? 50
        : inner(i) === 4
          ? 2
          : 1;
  },
};

// Keep forced moves above even the longest non-winning Gomoku lines.
export function lineThreat(g: Game, s: State, i: number) {
  const k = g === tic ? 3 : g === four ? 4 : 5;
  const len = (p: number) => Math.max(...shape(s.b, i, p, g.w, g.h));
  return len(s.turn) >= k ? 2 : len(3 - s.turn) >= k ? 1 : 0;
}

export function winningLine(g: Game, s: State) {
  if (s.winner <= 0 || (g !== tic && g !== four && g !== gomoku)) return;
  const k = g === tic ? 3 : g === four ? 4 : 5;
  for (const [x, y] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ]) {
    let count = 1;
    const ends = [-1, 1].map((d) => {
      let end = s.last;
      while (true) {
        const next = step(end, g.w, g.h, d * x, d * y);
        if (s.b[next] !== s.winner) return end;
        end = next;
        count++;
      }
    });
    if (count >= k) return ends;
  }
}
