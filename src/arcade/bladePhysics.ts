import type { ArcadeProps } from "./types.ts";

export const flightMs = 160;
// Angles are clockwise from six o'clock, the fixed line of the throw.
const logs = [
  { blades: [108], apples: [48, 216], ammo: 5 },
  { blades: [77, 250], apples: [165, 299], ammo: 6 },
  { blades: [12, 137, 278], apples: [76, 211], ammo: 7 },
  { blades: [40, 170, 298], apples: [105, 245], ammo: 8 },
  { blades: [65, 114, 226, 330], apples: [165, 274], ammo: 9 },
];
export type Target = {
  stage: number;
  seat: 1 | 2;
  scores: [number, number];
  blades: number[];
  apples: number[];
  left: number;
};
export function target(
  stage = 1,
  seat: 1 | 2 = 1,
  scores: [number, number] = [0, 0],
): Target {
  const { blades, apples, ammo } = logs[stage - 1];
  return {
    stage,
    seat,
    scores,
    blades: [...blades],
    apples: [...apples],
    left: ammo,
  };
}

export function rotation(stage: number, ms: number) {
  const t = ms / 1000;
  switch (stage) {
    case 1:
      return 80 * t;
    case 2:
      return -110 * t - 15 * Math.sin(1.75 * t);
    case 3:
      return 118 * t + 34 * Math.sin(2.2 * t);
    case 4:
      return -90 * t - 68 * Math.sin(2 * t);
    default:
      return 107 * t + 66 * Math.sin(2.4 * t) + 12 * Math.sin(4.1 * t);
  }
}
const wrap = (a: number) => ((a % 360) + 360) % 360;
export const distance = (a: number, b: number) =>
  Math.abs(wrap(a - b + 180) - 180);

// The guard spans 0.26 log radii at a distance of 1.15 radii. Its arc
// determines clearance; gameplay never depends on screen size or FPS.
export function impact(b: Target, ms: number) {
  const angle = wrap(-rotation(b.stage, ms));
  if (b.blades.some((a) => distance(a, angle) < 13))
    return { kind: "clang" as const, board: b };
  const apples = b.apples.filter((a) => distance(a, angle) > 11);
  const fruit = apples.length !== b.apples.length;
  const scores: [number, number] = [...b.scores];
  scores[b.seat - 1] += fruit ? 3 : 1;
  const board: Target = {
    ...b,
    scores,
    apples,
    left: b.left - 1,
    blades: [...b.blades, angle],
  };
  return { kind: fruit ? ("slice" as const) : ("wood" as const), board };
}

export function nextTurn(b: Target, solo: boolean): Target | null {
  if (solo)
    return b.left === 0 && b.stage < logs.length
      ? target(b.stage + 1, 1, b.scores)
      : null;
  if (b.seat === 1) return target(b.stage, 2, b.scores);
  return b.stage === 3 ? null : target(b.stage + 1, 1, b.scores);
}

export function outcome(b: Target, solo: boolean): 1 | 2 | -1 {
  if (solo) return b.stage === logs.length && !b.left ? 1 : 2;
  return b.scores[0] === b.scores[1] ? -1 : b.scores[0] > b.scores[1] ? 1 : 2;
}

// Choose a launch time, never a forced hit. The computer gets the same
// board, flight time, collision rules and score as a player.
export function botDelay(
  b: Target,
  now: number,
  difficulty: ArcadeProps["difficulty"],
  rng = Math.random,
) {
  const ease = difficulty === "Expert" ? 0 : difficulty === "Moderate" ? 1 : 2;
  const think = 380 + ease * 100 + 300 * rng();
  const scatter = [38, 220, 375][ease];
  let choice = think,
    best = -Infinity;
  for (let wait = think; wait < think + 1200; wait += 50) {
    const angle = -rotation(b.stage, now + wait + flightMs);
    const space = Math.min(...b.blades.map((a) => distance(a, angle)));
    const bonus = b.apples.some((a) => distance(a, angle) < 8)
      ? [1, 0.28, 0.12][ease]
      : 0;
    const rank =
      Math.min(space, 26) / 26 + bonus + rng() * 0.24 - (wait - think) / 3600;
    if (rank > best) {
      choice = wait;
      best = rank;
    }
  }
  return choice + (rng() * 2 - 1) * scatter;
}
