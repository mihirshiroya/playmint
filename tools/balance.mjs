// Reproducible sparring partner, not a substitute for human playtesting.
import { games, choose } from "../src/games/index.ts";
import { start, move } from "../src/games/base.ts";
import { lineThreat } from "../src/games/lines.ts";
import { problem } from "../src/games/brain.ts";
function random(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function casual(g, s, r) {
  const moves = g.moves(s);
  if (g === games.math) {
    const answer = problem(s).correct;
    return r() < 0.74 ? answer : (answer + 1 + Math.floor(3 * r())) % 4;
  }
  // A casual opponent usually looks one move ahead but sometimes overlooks tactics.
  const lapse = r() < 0.18;
  const view =
    g === games.memory
      ? { ...s, deck: [] }
      : g === games.sea
        ? {
            ...s,
            b: [],
            fleets: [],
            shots: s.shots.map((a, i) => (i === s.turn - 1 ? a : [])),
          }
        : s;
  let best = -Infinity,
    pick;
  for (const i of moves) {
    const urgency = g === games.gomoku ? lineThreat(g, s, i) : 0;
    const score =
      (urgency === 2 || (urgency && !lapse) ? urgency * 1e6 : 0) +
      (lapse ? 0 : (g.weight?.(view, i) ?? 0)) +
      r() * 0.09;
    if (score > best) {
      pick = i;
      best = score;
    }
  }
  return pick;
}
const level = process.argv[2] ?? "Moderate";
const firstSeed = Number(process.env.FIRST_SEED ?? 607);
const rounds = Number(process.argv[3] ?? 40);
for (const [id, g] of Object.entries(games)) {
  if (process.argv[4] && !process.argv.slice(4).includes(id)) continue;
  const totals = [0, 0, 0, 0];
  let actions = 0;
  const pairs = Math.min(
    rounds,
    id === "go" ? Number(process.env.GO_PAIRS ?? 4) : rounds,
  );
  for (let n = 0; n < pairs; n++)
    for (const bot of [1, 2]) {
      const seed = firstSeed + Math.imul(n, 73513),
        dice = random(seed),
        player = random(seed + 371),
        computer = random(seed + 822);
      let s = start(g, 2, dice);
      for (let j = 0; j < 2400 && !s.winner; j++) {
        const action =
          s.turn === bot ? choose(g, s, computer, level) : casual(g, s, player);
        const next = move(g, s, action, dice);
        if (next === s) throw Error(id + " illegal action");
        s = next;
        actions++;
      }
      totals[!s.winner ? 3 : s.winner === -1 ? 2 : s.winner === bot ? 0 : 1]++;
    }
  console.log(id, ...totals, Math.round(actions / (2 * pairs)));
}
