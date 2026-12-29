import { chess, chessChoice } from "./chess.ts";
import { move, type State, type Game } from "./base.ts";
import { tic, four, ultimate, gomoku, inner, lineThreat } from "./lines.ts";
import { go, reversi, checkers, jump } from "./strategy.ts";
import { ludo, sea, dots, safe, spot } from "./table.ts";
import { hex, havannah, chinese } from "./axial.ts";
import { originals } from "./islands.ts";
import { math, memory, problem } from "./brain.ts";

export const levels = ["Beginner", "Moderate", "Expert"] as const;
export type Difficulty = (typeof levels)[number];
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

function checkerScore(s: State, m: number) {
  const next = move(checkers, s, m),
    dest = m % 64;
  if (next.winner === s.turn) return 100;
  if (next.turn === s.turn) return 8;
  const exposed = checkers
    .moves(next)
    .some(
      (reply) =>
        jump(reply) && (Math.floor(reply / 64) + (reply % 64)) / 2 === dest,
    );
  const promotion = s.b[Math.floor(m / 64)] <= 2 && next.b[dest] > 2;
  return (promotion ? 6 : 0) - (exposed ? 4 : 0);
}

function raceScore(s: State, i: number) {
  const distance = s.extra[i] < 0 ? 0 : s.extra[i] + s.roll;
  if (distance === 56) return 20;
  if (!distance) return 7;
  if (distance >= 51) return 6;
  const cell = spot(i, distance, s.n);
  if (safe.includes(cell)) return 5;
  const captures = s.extra.some(
    (v, j) =>
      Math.floor(j / 4) !== s.turn - 1 &&
      v >= 0 &&
      v < 51 &&
      spot(j, v, s.n) === cell,
  );
  return (captures ? 4 : 0) + distance / 20;
}

// Different boards have different penalties for departing from the top move.
// Picking a side line is cheap in Gomoku but costly in a short tactical game.
function variation(g: Game, easy: boolean) {
  if (easy) return g === gomoku ? 0.58 : 0.43;
  if (g === gomoku) return 0.28;
  if (g === hex || g === four) return 0.23;
  if (
    [
      chinese,
      dots,
      ultimate,
      sea,
      havannah,
      originals.drift,
      originals.orbit,
      go,
    ].includes(g)
  )
    return 0.18;
  return 0.12;
}

// The bot only evaluates public information. Its random choices never decide
// a roll, a shuffle, or a ship location.
export function choose(
  g: Game,
  state: State,
  rng = Math.random,
  level: Difficulty = "Moderate",
) {
  if (state.winner) return -1;
  if (g === chess) return chessChoice(state, rng, level);
  const s =
    g === sea
      ? {
          ...state,
          b: [],
          fleets: [],
          shots: state.shots.map((a, i) => (i === state.turn - 1 ? a : [])),
        }
      : g === memory
        ? { ...state, deck: undefined }
        : state;
  const legal = g.moves(s);
  if (legal.length <= 1) return legal[0] ?? -1;
  const expert = level === "Expert",
    easy = level === "Beginner";
  if (g === math) {
    const { correct } = problem(s);
    return rng() < (easy ? 0.48 : expert ? 0.96 : 0.74)
      ? correct
      : (correct + 1 + Math.floor(3 * rng())) % 4;
  }
  const pick = (items: number[]) => items[Math.floor(rng() * items.length)];
  if (g === memory) {
    // Always recognise a just-seen pair. Recall of older cards is imperfect.
    const remembered = (s.known ?? []).filter(Boolean).length;
    if (remembered > 4 && rng() < (expert ? 0 : easy ? 0.42 : 0.17))
      return pick(legal);
  }
  const lines = g === tic || g === gomoku || g === four;
  const plan = expert || rng() < (easy ? 0.04 : g === checkers ? 0.1 : 0.19);
  const explore = !expert && g !== memory && rng() < variation(g, easy);
  const ranked = legal
    .map((i) => {
      let value = g.weight?.(s, i) ?? 0;
      if (g === tic && expert) value = -solve(move(g, s, i));
      else if (lines) {
        const threat = lineThreat(g, s, i);
        if (threat === 2) value = 1e8;
        else if (threat) value = 1e7;
        else if (g === four && plan && i >= 7) {
          const next = { ...s, b: s.b.slice(), turn: 3 - s.turn };
          next.b[i] = s.turn;
          if (lineThreat(g, next, i - 7) === 2) value = -1e6;
        }
      } else if (g === checkers && plan) value = checkerScore(s, i);
      else if (g === ludo && plan) value = raceScore(s, i);
      else if (g === reversi && plan) {
        const corner = (i % 8 < 2 ? 0 : 7) + (i < 16 ? 0 : 56);
        if (
          !s.b[corner] &&
          [1, 7, 8, 9].includes(Math.abs(corner - i)) &&
          Math.abs((i % 8) - (corner % 8)) <= 1
        )
          value -= 5;
        if (expert) {
          const next = move(g, s, i);
          if (next.turn !== s.turn) value -= g.moves(next).length * 0.45;
        }
      } else if (g === ultimate) {
        if (value === 100 && move(g, s, i).winner === s.turn) value = 1e8;
        else if (plan && s.extra[inner(i)]) value -= 2;
      } else if (g === hex && plan && value < 100) {
        const axis = s.turn === 1 ? 1 : 0;
        const pos = hex.map.coords(i)[axis];
        const forward = hex.map.near[i].filter(
          (j) => s.b[j] === s.turn && hex.map.coords(j)[axis] !== pos,
        ).length;
        value += forward * (expert ? 1.2 : 0.12);
      }
      return { i, value, tie: rng() };
    })
    .sort((a, b) => b.value - a.value || b.tie - a.tie);
  const best = ranked[0];
  if (
    g === go &&
    (best.value <= 0 || (s.streak && best.value < 100 && legal.length < 28))
  )
    return 361;

  if (
    !explore ||
    best.value >= 1e8 ||
    (g === go && best.value >= 300) ||
    (g === dots && best.value >= 20) ||
    ((g === hex || g === havannah) && best.value >= 200)
  )
    return best.i;
  // Explore nearby alternatives rather than arbitrary distant spaces.
  if (g === gomoku) {
    return ranked[Math.floor(rng() * Math.min(ranked.length, easy ? 30 : 12))]
      .i;
  }
  return pick(legal);
}
