import test from "node:test";
import assert from "node:assert/strict";
import {
  botDelay,
  distance,
  flightMs,
  impact,
  nextTurn,
  outcome,
  rotation,
  target,
} from "../src/arcade/bladePhysics.ts";

test("blade clearance wraps at the seam and clang leaves everything untouched", () => {
  const b = { ...target(), blades: [359] };
  assert.equal(distance(359, 1), 2);
  const result = impact(b, 0);
  assert.equal(result.kind, "clang");
  assert.equal(result.board, b);
  assert.equal(impact({ ...b, blades: [347] }, 0).kind, "wood");
});

test("apples score once, with seat-specific scoring at the actual impact angle", () => {
  const b = target(1, 2);
  const hit = impact(b, 1800);
  assert.equal(hit.kind, "slice");
  assert.equal(hit.board.apples.includes(216), false);
  assert.equal(hit.board.blades.at(-1), 216);
  assert.deepEqual(hit.board.scores, [0, 3]);
  assert.deepEqual(b.scores, [0, 0]);
  assert.equal(hit.board.left, b.left - 1);
  assert.equal(impact(hit.board, 1800 + 4500).kind, "clang");
});

test("solo can finish all five targets, misses end the challenge", () => {
  let b = target();
  assert.equal(nextTurn(b, true), null);
  assert.equal(outcome(b, true), 2);
  for (let stage = 1; stage <= 5; stage++) {
    assert.equal(b.stage, stage);
    let ms = flightMs;
    while (b.left) {
      let result = impact(b, ms);
      const timeout = ms + 15000;
      while (result.kind === "clang" && ms < timeout)
        result = impact(b, (ms += 25));
      assert.notEqual(result.kind, "clang");
      b = result.board;
      ms += flightMs;
    }
    if (stage < 5) b = nextTurn(b, true);
  }
  assert.equal(nextTurn(b, true), null);
  assert.equal(outcome(b, true), 1);
  assert.ok(b.scores[0] >= 35);
});

test("matched rounds reset the target, preserve scores and support ties", () => {
  let b = target();
  for (let stage = 1; stage <= 3; stage++) {
    const first = impact(b, flightMs).board;
    const replay = nextTurn(first, false);
    assert.deepEqual(replay.blades, b.blades);
    assert.deepEqual(replay.apples, b.apples);
    assert.equal(replay.left, b.left);
    assert.equal(replay.seat, 2);
    assert.deepEqual(replay.scores, first.scores);
    const second = impact(replay, flightMs).board;
    assert.equal(outcome(second, false), -1);
    b = nextTurn(second, false);
  }
  assert.equal(b, null);
});

test("computer uses legal timing, with stronger play at higher levels", () => {
  const levels = ["Beginner", "Moderate", "Expert"];
  const totals = levels.map((level) => {
    let seed = 3301,
      points = 0;
    const rng = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 120; i++) {
      let ms = 0,
        b = target(1 + (i % 3), 2);
      while (b.left) {
        const delay = botDelay(b, ms, level, rng);
        assert.ok(delay > 0 && delay < 2600);
        ms += delay + flightMs;
        const result = impact(b, ms);
        if (result.kind === "clang") break;
        b = result.board;
      }
      points += b.scores[1];
    }
    return points;
  });
  assert.ok(totals[0] < totals[1] && totals[1] < totals[2]);
});

test("late logs change direction while early ones are predictable", () => {
  assert.ok(rotation(1, 1000) > rotation(1, 900));
  assert.ok(rotation(2, 1000) < rotation(2, 900));
  for (const stage of [4, 5]) {
    const series = Array.from({ length: 50 }, (_, i) =>
      rotation(stage, i * 100),
    );
    assert.ok(series.some((a, i) => series[i + 1] > a));
    assert.ok(series.some((a, i) => series[i + 1] < a));
  }
});
