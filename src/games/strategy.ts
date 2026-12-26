import {
  advance,
  dirs,
  range,
  score,
  step,
  type Game,
  type State,
} from "./base.ts";
function flips(b: number[], i: number, p: number) {
  return dirs.flatMap(([x, y]) => {
    let j = i;
    const row: number[] = [];
    while (b[(j = step(j, 8, 8, x, y))] === 3 - p) row.push(j);
    return b[j] === p ? row : [];
  });
}
export const reversi: Game = {
  title: "Reversi",
  w: 8,
  h: 8,
  help: "Bracket enemy discs to flip them. No legal move skips a turn. Most discs wins.",
  setup({ b }) {
    b[27] = b[36] = 2;
    b[28] = b[35] = 1;
  },
  moves: ({ b, turn }) =>
    range(64).filter((i) => !b[i] && flips(b, i, turn).length),
  play(s, i) {
    const row = flips(s.b, i, s.turn);
    for (const j of [...row, i]) s.b[j] = s.turn;
    s.message = "Flipped " + row.length;
    advance(s);
    if (!reversi.moves(s).length) {
      advance(s);
      s.message += " · Opponent passes";
      if (!reversi.moves(s).length)
        score(
          s,
          [1, 2].map((p) => s.b.filter((v) => v === p).length),
        );
    }
  },
  weight: (s, i) =>
    [0, 7, 56, 63].includes(i) ? 100 : flips(s.b, i, s.turn).length,
};
export const owner = (v: number) => (v > 2 ? v - 2 : v);
export const jump = (m: number) => Math.abs(Math.floor(m / 64) - (m % 64)) > 9;
function steps({ b, turn, target }: State) {
  const simple: number[] = [],
    jumps: number[] = [];
  b.forEach((piece, i) => {
    if (owner(piece) !== turn || (target >= 0 && target !== i)) return;
    for (const [x, y] of dirs.slice(4)) {
      if (piece <= 2 && y !== (turn === 1 ? -1 : 1)) continue;
      const j = step(i, 8, 8, x, y),
        k = step(i, 8, 8, x * 2, y * 2);
      if (b[j] === 0) simple.push(i * 64 + j);
      if (owner(b[j]) === 3 - turn && b[k] === 0) jumps.push(i * 64 + k);
    }
  });
  return target >= 0 || jumps.length ? jumps : simple;
}
export const checkers: Game = {
  title: "Checkers",
  w: 8,
  h: 8,
  help: "Select a piece, then its destination. Jump whenever possible and finish each chain. Reach the far row to crown a king. Draw after 80 quiet king moves.",
  setup({ b }) {
    b.forEach((_, i) => {
      if (((i % 8) + Math.floor(i / 8)) % 2)
        b[i] = i < 24 ? 2 : i >= 40 ? 1 : 0;
    });
  },
  moves: steps,
  play(s, m) {
    const a = Math.floor(m / 64),
      i = m % 64,
      p = s.b[a],
      crown = p <= 2 && (i < 8 || i >= 56);
    s.last = i;
    s.b[a] = 0;
    s.b[i] = crown ? p + 2 : p;
    s.streak = jump(m) || p <= 2 ? 0 : s.streak + 1;
    if (jump(m)) {
      s.b[(a + i) / 2] = 0;
      s.target = i;
      if (!crown && steps(s).length) {
        s.message = "Continue the jump";
        return;
      }
    }
    s.target = -1;
    s.message = crown ? "Crowned a king" : jump(m) ? "Captured a piece" : "";
    advance(s);
    if (!steps(s).length) s.winner = 3 - s.turn;
    else if (s.streak >= 80) s.winner = -1;
  },
  weight: (s, m) => (m % 64 < 8 || m % 64 >= 56 ? 10 : 1),
};
const near = (i: number) =>
  dirs
    .slice(0, 4)
    .map(([x, y]) => step(i, 19, 19, x, y))
    .filter((j) => j >= 0);
function group(b: number[], i: number) {
  const stones = new Set([i]),
    border = new Set<number>();
  for (const j of stones)
    for (const k of near(j)) {
      if (b[k] === b[i]) stones.add(k);
      else border.add(b[k]);
    }
  return { stones, border };
}
function place(s: State, i: number) {
  const b = s.b.slice();
  b[i] = s.turn;
  let captures = 0;
  for (const j of near(i))
    if (b[j] === 3 - s.turn) {
      const { stones, border } = group(b, j);
      if (!border.has(0))
        for (const k of stones) {
          b[k] = 0;
          captures++;
        }
    }
  if (
    (!captures && !group(b, i).border.has(0)) ||
    (captures && s.history.includes(b.join("")))
  )
    return;
  return { b, captures };
}
export function area(b: number[]) {
  const points = [0, 0],
    visited = new Set<number>();
  b.forEach((v, i) => {
    if (v) points[v - 1]++;
    else if (!visited.has(i)) {
      const { stones, border } = group(b, i);
      for (const k of stones) visited.add(k);
      if (border.size === 1) points[Array.from(border)[0] - 1] += stones.size;
    }
  });
  points[1] += 7.5;
  return points;
}
export const go: Game = {
  title: "Go",
  w: 19,
  h: 19,
  help: "Surround stones to capture. No suicide or repeated positions. Play out dead groups before passing. Two passes score stones and enclosed space. White gets 7.5.",
  moves: (s) => [...range(361).filter((i) => !s.b[i] && place(s, i)), 361],
  play(s, i) {
    if (i === 361) {
      s.message = "Passed";
      if (++s.streak === 2) score(s, area(s.b));
    } else {
      const result = place(s, i)!;
      s.streak = 0;
      s.history = [...s.history, s.b.join("")];
      s.b = result.b;
      if (result.captures) s.message = "Captured " + result.captures;
    }
    advance(s);
  },
  weight(s, i) {
    if (i === 361)
      return s.streak && area(s.b)[s.turn - 1] > area(s.b)[2 - s.turn]
        ? 10000
        : 0;
    const adj = near(i);
    return (
      place(s, i)!.captures * 100 +
      (adj.every((j) => s.b[j] === s.turn)
        ? -1
        : adj.filter((j) => s.b[j] === 3 - s.turn).length + 1)
    );
  },
};
