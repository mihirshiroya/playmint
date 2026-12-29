import test from "node:test";
import assert from "node:assert/strict";
import {
  bout,
  step,
  cancelInput,
  RADIUS,
  STEP,
  TARGET,
  remotePad,
  restore,
  snapshot,
} from "../src/arcade/sumoPhysics.ts";

const quiet = () => {};
function fighting() {
  const g = bout();
  for (let i = 0; i < 240 && g.phase === "ready"; i++) step(g, quiet);
  assert.equal(g.phase, "fight");
  return g;
}
test("sumo countdown and cancelled gestures cannot trigger a dash", () => {
  const g = bout();
  g.pads[0].down = true;
  g.pads[0].x = 1;
  for (let i = 0; i < 100; i++) step(g, quiet);
  assert.equal(g.actors[0].x, -0.47);
  cancelInput(g);
  for (let i = 0; i < 160; i++) step(g, quiet);
  assert.equal(g.actors[0].x, -0.47);
});
test("sumo transfers momentum on impact and damps free motion", () => {
  const game = fighting();
  const [left, right] = game.actors;
  left.x = -RADIUS;
  right.x = RADIUS;
  left.vx = 3;
  left.vy = 0.07;
  const sounds = [];
  step(game, (c) => sounds.push(c));
  assert.deepEqual(sounds, ["slam"]);
  assert.ok(right.vx > left.vx);
  assert.ok(left.vx + right.vx < 3);
  assert.ok(Math.abs(left.vy - 0.07) < 0.01);
  assert.ok(
    Math.hypot(left.x - right.x, left.y - right.y) >= 2 * RADIUS - 0.001,
  );
});
test("sumo simultaneous charges are symmetric and respect recovery", () => {
  const game = fighting();
  for (const p of game.pads) p.down = true;
  for (let i = 0; i < 90; i++) step(game, quiet);
  for (const p of game.pads) {
    p.down = false;
    p.release = true;
  }
  const cues = [];
  for (let i = 0; i < 50; i++) {
    for (const p of game.pads) p.release = true;
    step(game, (c) => cues.push(c));
  }
  assert.equal(cues.filter((x) => x === "rush").length, 2);
  assert.equal(cues.filter((x) => x === "slam").length, 1);
  assert.ok(Math.abs(game.actors[0].x + game.actors[1].x) < 1e-5);
});
test("sumo ring out scores once per round and the first to three wins", () => {
  const g = fighting();
  for (let n = 0; n < TARGET; n++) {
    g.actors[1].x = 1.1;
    step(g, quiet);
    assert.equal(g.phase, "out");
    assert.deepEqual(g.score, [n + 1, 0]);
    for (let i = 0; i < 420 && g.phase !== "fight" && g.phase !== "over"; i++)
      step(g, quiet);
  }
  assert.equal(g.phase, "over");
  step(g, quiet);
  assert.deepEqual(g.score, [3, 0]);
  assert.equal(restore(snapshot(g)).phase, "over");
});
test("sumo overtime handles double outs with a replay", () => {
  const g = fighting();
  for (let i = 0; i < 26 / STEP && g.phase === "fight"; i++) step(g, quiet);
  assert.equal(g.phase, "out");
  assert.equal(g.point, null);
  assert.deepEqual(g.score, [0, 0]);
});
test("sumo bot plays full rounds with valid network frames", () => {
  for (const skill of ["Beginner", "Moderate", "Expert"]) {
    const g = bout();
    let seed = 104;
    const random = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 120 / STEP && g.phase !== "over"; i++) {
      step(g, quiet, skill, random);
      if (i % 6 === 0) {
        const state = snapshot(g);
        assert.ok(JSON.stringify(state).length < 3000);
        assert.deepEqual(snapshot(restore(state)), state);
      }
    }
    assert.equal(g.phase, "over");
    assert.equal(g.score[1], TARGET);
  }
});
test("sumo guest controls only its own wrestler; malformed frames and inputs are ignored", () => {
  const game = fighting();
  for (const bad of [
    undefined,
    [NaN, 1, true, false],
    [3, 0, true, false],
    [1, 0, true, true],
  ]) {
    remotePad(game, bad);
    assert.equal(game.pads[1].down, false);
  }
  remotePad(game, [-1, 0, true, false]);
  for (let i = 0; i < 15; i++) step(game, quiet);
  assert.ok(game.actors[1].x < 0.47);
  assert.equal(game.actors[0].x, -0.47);
  remotePad(game, [-1, 0, false, true]);
  step(game, quiet);
  assert.ok(game.actors[1].dash > 0);
  for (const bad of [null, [1], Array(27).fill(NaN), Array(27).fill(99)])
    assert.equal(restore(bad), null);
});
