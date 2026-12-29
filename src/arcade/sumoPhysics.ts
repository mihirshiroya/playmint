// Positions use ring radii and time is in seconds. The simulated athletes
// have equal mass. All controls, including the computer's, use the same rules.
import type { Difficulty } from "../games/ai.ts";
import type { ArcadeSound } from "./types.ts";

export const RADIUS = 0.198;
export const STEP = 1 / 120;
export const TARGET = 3;
const FULL_POWER = 0.64;
export const RECOVERY = 0.76;
const OVERTIME = 16;
export type Side = 0 | 1;
export type Pad = {
  down: boolean;
  x: number;
  y: number;
  release: boolean;
};
export const pad = (): Pad => ({ down: false, x: 0, y: 0, release: false });
const wrestler = (side: Side) => ({
  x: side ? 0.47 : -0.47,
  y: 0,
  vx: 0,
  vy: 0,
  angle: side ? Math.PI : 0,
  cooldown: 0,
  power: 0,
  dazed: 0,
  dash: 0,
});
type Athlete = ReturnType<typeof wrestler>;
export type Phase = "ready" | "fight" | "out" | "over";
export function bout() {
  return {
    actors: [wrestler(0), wrestler(1)] as [Athlete, Athlete],
    score: [0, 0] as [number, number],
    pads: [pad(), pad()] as [Pad, Pad],
    phase: "ready" as Phase,
    clock: 1.6,
    limit: 1,
    point: null as Side | null,
    impact: { time: 0, x: 0, y: 0 },
    botDelay: 0,
  };
}
export type Bout = ReturnType<typeof bout>;
type Cue = (tone: ArcadeSound) => void;

export function cancelInput(game: Bout) {
  game.pads = [pad(), pad()];
  for (const a of game.actors) a.power = 0;
  game.botDelay = 0;
}

function face(a: Athlete, x: number, y: number) {
  const delta = Math.atan2(y, x) - a.angle;
  a.angle += Math.atan2(Math.sin(delta), Math.cos(delta)) * 0.22;
}

function steer(a: Athlete, rival: Athlete, input: Pad, cue: Cue) {
  a.dazed = Math.max(0, a.dazed - STEP);
  a.cooldown = Math.max(0, a.cooldown - STEP);
  a.dash = Math.max(0, a.dash - STEP);
  const force = Math.min(1, Math.hypot(input.x, input.y));
  const aim =
    force > 0.12 && (input.down || input.release)
      ? Math.atan2(input.y, input.x)
      : Math.atan2(rival.y - a.y, rival.x - a.x);
  const nx = Math.cos(aim),
    ny = Math.sin(aim);
  if (a.dazed === 0) {
    face(a, nx, ny);
    if (input.down) {
      a.vx += nx * force * STEP * 5;
      a.vy += ny * force * STEP * 5;
      if (!a.cooldown) a.power = Math.min(1, a.power + STEP / FULL_POWER);
    }
    if (input.release && !a.cooldown) {
      const speed = 2.05 + 2.05 * a.power;
      a.vx += nx * speed;
      a.vy += ny * speed;
      a.cooldown = RECOVERY;
      a.dash = 0.19;
      cue("rush");
    }
  }
  if (input.release || !input.down) a.power = 0;
  input.release = false;
}

function travel(a: Athlete) {
  // Feet drag less when the wrestler loses their footing.
  const drag = Math.exp(-(a.dazed > 0 ? 2.75 : 5.65) * STEP);
  a.vx *= drag;
  a.vy *= drag;
  a.x += a.vx * STEP;
  a.y += a.vy * STEP;
}

function collide(game: Bout, cue: Cue) {
  const [a, b] = game.actors;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= RADIUS * 2) return;
  const nx = dist ? dx / dist : 1,
    ny = dist ? dy / dist : 0;
  // Correct overlap symmetrically, then resolve only relative motion along
  // the line of impact. Glancing hits retain their tangential momentum.
  const separation = (RADIUS * 2 - dist) * 0.5;
  a.x -= separation * nx;
  a.y -= separation * ny;
  b.x += separation * nx;
  b.y += separation * ny;
  const incomingA = a.vx * nx + a.vy * ny;
  const incomingB = -b.vx * nx - b.vy * ny;
  const speed = incomingA + incomingB;
  if (speed <= 0) return;
  const impulse = speed * (a.dash || b.dash ? 0.78 : 0.57);
  a.vx -= nx * impulse;
  a.vy -= ny * impulse;
  b.vx += nx * impulse;
  b.vy += ny * impulse;
  if (speed > 1.35) {
    if (incomingA > incomingB + 0.35) b.dazed = 0.16;
    if (incomingB > incomingA + 0.35) a.dazed = 0.16;
    a.dash = b.dash = 0;
    if (game.impact.time <= 0) {
      game.impact = { time: 0.22, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      cue("slam");
    }
  }
}

// Sample the visible positions only at reaction intervals. The computer
// predicts movement imperfectly and tries to circle back near the rim.
export function spar(game: Bout, level: Difficulty, random = Math.random) {
  game.botDelay -= STEP;
  if (game.botDelay > 0) return;
  const skill = level === "Expert" ? 0.83 : level === "Moderate" ? 0.69 : 0.45;
  game.botDelay = (0.27 - 0.17 * skill) * (0.8 + 0.4 * random());
  const [other, self] = game.actors;
  const pad = game.pads[1];
  const dist = Math.hypot(self.x - other.x, self.y - other.y);
  const retreat =
    Math.hypot(self.x, self.y) > game.limit * (0.88 - 0.17 * skill);
  const wobble = (random() - 0.5) * (1.35 - 1.11 * skill);
  const prediction = 0.14 * skill;
  const aim =
    (retreat
      ? Math.atan2(-self.y, -self.x)
      : Math.atan2(
          other.y + other.vy * prediction - self.y,
          other.x + other.vx * prediction - self.x,
        )) + wobble;
  pad.x = Math.cos(aim);
  pad.y = Math.sin(aim);
  pad.release =
    !retreat &&
    self.power > 0.42 + random() * 0.51 &&
    dist < 1.14 - 0.31 * skill &&
    random() < 0.54 + 0.41 * skill;
  pad.down = !pad.release && random() > 0.26 * (1 - skill);
}

export function step(
  game: Bout,
  cue: Cue,
  level?: Difficulty,
  random = Math.random,
) {
  if (game.phase === "over") return;
  game.impact.time = Math.max(0, game.impact.time - STEP);
  if (game.phase !== "fight") {
    game.clock -= STEP;
    if (game.phase === "out") {
      for (const a of game.actors) travel(a);
    }
    if (game.clock <= 0) {
      if (game.phase === "ready") {
        game.phase = "fight";
        game.clock = 0;
        cue("gong");
      } else if (game.score.includes(TARGET)) {
        game.phase = "over";
      } else {
        const score = game.score;
        Object.assign(game, bout(), { score });
      }
    }
    return;
  }
  game.clock += STEP;
  game.limit = Math.max(0.18, 1 - Math.max(0, game.clock - OVERTIME) * 0.095);
  if (level) spar(game, level, random);
  const [a, b] = game.actors;
  steer(a, b, game.pads[0], cue);
  steer(b, a, game.pads[1], cue);
  travel(a);
  travel(b);
  collide(game, cue);
  const outA = Math.hypot(a.x, a.y) > game.limit;
  const outB = Math.hypot(b.x, b.y) > game.limit;
  if (!outA && !outB) return;
  game.point = outA && outB ? null : outA ? 1 : 0;
  if (game.point !== null) game.score[game.point]++;
  game.phase = "out";
  game.clock = 1.55;
  cancelInput(game);
  cue("gong");
}

// Only the host can score and advance time. Use a compact numeric payload
// and validate every component before reconstructing a display snapshot.
const phaseNames: Phase[] = ["ready", "fight", "out", "over"];
export function snapshot(g: Bout) {
  return [
    phaseNames.indexOf(g.phase),
    g.clock,
    g.limit,
    g.point ?? -1,
    ...g.score,
    g.impact.time,
    g.impact.x,
    g.impact.y,
    ...g.actors.flatMap((a) => [
      a.x,
      a.y,
      a.angle,
      a.vx,
      a.vy,
      a.cooldown,
      a.power,
      a.dazed,
      a.dash,
    ]),
  ].map((v) => Math.round(v * 10000) / 10000);
}

export function restore(values: unknown): Bout | null {
  if (
    !Array.isArray(values) ||
    values.length !== 27 ||
    !values.every(Number.isFinite)
  )
    return null;
  const [phase, clock, limit, point, left, right, time, x, y] = values;
  if (
    !Number.isInteger(phase) ||
    !phaseNames[phase] ||
    clock < -STEP ||
    clock > 26 ||
    limit < 0.17 ||
    limit > 1 ||
    ![-1, 0, 1].includes(point) ||
    ![left, right].every((n) => Number.isInteger(n) && n >= 0 && n <= TARGET) ||
    (left === TARGET && right === TARGET) ||
    (phase === 3 && Math.max(left, right) !== TARGET) ||
    time < 0 ||
    time > 0.23 ||
    Math.max(Math.abs(x), Math.abs(y)) > 2
  )
    return null;
  const game = bout();
  game.phase = phaseNames[phase];
  game.point = point === -1 ? null : point;
  game.clock = clock;
  game.limit = limit;
  game.score = [left, right];
  game.impact = { time, x, y };
  for (let i = 0; i < 2; i++) {
    const [x, y, angle, vx, vy, cooldown, power, dazed, dash] = values.slice(
      9 + i * 9,
    );
    if (
      Math.max(Math.abs(x), Math.abs(y)) > 4 ||
      Math.abs(angle) > 1000 ||
      Math.max(Math.abs(vx), Math.abs(vy)) > 16 ||
      ![cooldown, power, dazed, dash].every((n) => n >= 0 && n <= 1)
    )
      return null;
    game.actors[i] = { x, y, angle, vx, vy, cooldown, power, dazed, dash };
  }
  return game;
}

export function remotePad(game: Bout, input: unknown) {
  if (
    !Array.isArray(input) ||
    input.length !== 4 ||
    game.phase === "out" ||
    game.phase === "over"
  )
    return;
  const [x, y, down, release] = input;
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    Math.hypot(x, y) > 1.001 ||
    typeof down !== "boolean" ||
    typeof release !== "boolean" ||
    (down && release)
  )
    return;
  const pad = game.pads[1];
  if (!down && !release) game.actors[1].power = 0;
  pad.x = x;
  pad.y = y;
  pad.down = down;
  // A stop update may arrive in the same physics tick as the preceding lift.
  pad.release ||= release && game.phase === "fight";
}
