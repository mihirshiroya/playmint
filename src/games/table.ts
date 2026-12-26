import { advance, blank, range, score, type Game } from "./base.ts";
export const dots: Game = {
  title: "Dots and Boxes",
  w: 9,
  h: 9,
  multi: true,
  help: "Tap a gap between dots. Close a box to claim it and play again. Most boxes wins.",
  moves: (s) => range(81).filter((i) => i % 2 && !s.b[i]),
  play(s, i) {
    s.b[i] = s.turn;
    let count = 0;
    for (const d of (i % 9) % 2 ? [-9, 9] : [-1, 1]) {
      const j = i + d;
      if (s.b[j] === 0 && [1, -1, 9, -9].every((k) => s.b[j + k])) {
        s.b[j] = s.turn;
        count++;
      }
    }
    if (!count) advance(s);
    else s.message = "Claimed " + count + " · Play again";
    if (!dots.moves(s).length)
      score(
        s,
        range(s.n).map(
          (p) =>
            s.b.filter(
              (v, j) => v === p + 1 && (j % 9) % 2 && Math.floor(j / 9) % 2,
            ).length,
        ),
      );
  },
  weight(s, i) {
    return ((i % 9) % 2 ? [-9, 9] : [-1, 1]).reduce((total, d) => {
      const j = i + d;
      return (
        total +
        (s.b[j] === 0
          ? [0, 0, -1, 10][[1, -1, 9, -9].filter((k) => s.b[j + k]).length]
          : 0)
      );
    }, 0);
  },
};
function fleet(random: () => number) {
  const b = blank(100);
  for (const size of [5, 4, 3, 3, 2]) {
    const paths = range(100).flatMap((i) =>
      [1, 10]
        .map((d) => range(size).map((k) => i + d * k))
        .filter(
          (row) =>
            row.every((j) => b[j] === 0) &&
            (row[1] - i === 10 || (i % 10) + size <= 10),
        ),
    );
    for (const j of paths[Math.floor(random() * paths.length)]) b[j] = 1;
  }
  return b;
}
export const sea: Game = {
  title: "Hidden Fleet",
  w: 10,
  h: 10,
  help: "Five ships are deployed at random on each grid. Fire once per turn. Find all 17 enemy segments first.",
  setup(s, rng) {
    s.fleets = [fleet(rng), fleet(rng)];
    s.shots = [blank(100), blank(100)];
  },
  moves: (s) => range(100).filter((i) => !s.shots[s.turn - 1][i]),
  play(s, i) {
    s.shots = s.shots.map((a) => a.slice());
    s.b = s.shots[s.turn - 1];
    const hit = s.fleets[2 - s.turn][i];
    s.b[i] = hit ? 2 : 1;
    s.message =
      String.fromCharCode(65 + (i % 10)) +
      (Math.floor(i / 10) + 1) +
      (hit ? " · Hit" : " · Miss");
    if (s.b.filter((x) => x === 2).length === 17) s.winner = s.turn;
    else advance(s);
  },
  weight(s, i) {
    const grid = s.shots[s.turn - 1];
    return [
      i - 10,
      i + 10,
      ...(i % 10 ? [i - 1] : []),
      ...(i % 10 !== 9 ? [i + 1] : []),
    ].some((j) => grid[j] === 2)
      ? 5
      : 1;
  },
};
export const portals: Record<number, number> = {
  3: 22,
  8: 30,
  20: 41,
  28: 67,
  40: 59,
  51: 72,
  63: 83,
  71: 92,
  81: 99,
  17: 6,
  34: 13,
  48: 26,
  56: 38,
  62: 19,
  75: 54,
  88: 24,
  95: 73,
  98: 79,
};
export const snakes: Game = {
  title: "Snakes and Ladders",
  w: 10,
  h: 10,
  multi: true,
  help: "Roll to climb from 1 to 100. Climb ladders and slide down snakes. Finish on an exact roll.",
  setup(s) {
    s.extra = blank(s.n).fill(1);
  },
  moves: () => [0],
  play(s, _, rng) {
    s.roll = 1 + Math.floor(rng() * 6);
    s.die = { seat: s.turn, value: s.roll };
    const dest = s.extra[s.turn - 1] + s.roll;
    s.message =
      "Rolled " +
      s.roll +
      " · " +
      (dest > 100
        ? "Overshot"
        : dest + (portals[dest] ? " → " + portals[dest] : ""));
    if (dest <= 100) s.extra[s.turn - 1] = portals[dest] || dest;
    if (dest === 100) s.winner = s.turn;
    else advance(s);
  },
};
const quarter = [90, 91, 92, 93, 94, 95, 81, 66, 51, 36, 21, 6, 7];
function rotate(i: number, n: number): number {
  return n ? rotate((i % 15) * 15 + 14 - Math.floor(i / 15), n - 1) : i;
}
export const track = range(52).map((i) =>
  rotate(quarter[i % 13], Math.floor(i / 13)),
);
export function spot(token: number, d: number, n: number) {
  const side = Math.floor(token / 4) * (n === 2 ? 2 : 1);
  if (d < 0) return rotate([151, 154, 196, 199][token % 4], side);
  if (d >= 51) return rotate(106 + d - 51, side);
  return track[(1 + 13 * side + d) % 52];
}
export const safe = track.filter((_, i) => [1, 9].includes(i % 13));
export const ludo: Game = {
  title: "Ludo",
  w: 15,
  h: 15,
  multi: true,
  help: "Roll 6 to enter or play again. Land on rivals to send them back except on stars. Three sixes lose the roll. Bring four tokens home exactly.",
  setup(s) {
    s.extra = blank(s.n * 4).fill(-1);
  },
  moves: (s) =>
    !s.roll
      ? [-1]
      : range(4)
          .map((i) => 4 * (s.turn - 1) + i)
          .filter((i) =>
            s.extra[i] < 0 ? s.roll === 6 : s.extra[i] + s.roll <= 56,
          ),
  play(s, i, rng) {
    if (i === -1) {
      s.roll = 1 + Math.floor(rng() * 6);
      s.die = { seat: s.turn, value: s.roll };
      s.streak = s.roll === 6 ? s.streak + 1 : 0;
      s.message = "Rolled " + s.roll;
      if (s.streak < 3 && ludo.moves(s).length) {
        s.message += " · Choose a token";
        return;
      }
      s.message += s.streak === 3 ? " · Three sixes" : " · No move";
    } else {
      const d = (s.extra[i] = s.extra[i] < 0 ? 0 : s.extra[i] + s.roll);
      const cell = spot(i, d, s.n);
      s.message = "Moved token " + ((i % 4) + 1) + " · " + s.roll;
      if (!safe.includes(cell) && d < 51)
        s.extra.forEach((v, j) => {
          if (
            v >= 0 &&
            v < 51 &&
            Math.floor(j / 4) !== s.turn - 1 &&
            spot(j, v, s.n) === cell
          ) {
            s.extra[j] = -1;
            s.message += " · Capture";
          }
        });
      if (s.extra.slice(4 * s.turn - 4, 4 * s.turn).every((v) => v === 56))
        s.winner = s.turn;
      if (s.roll === 6) {
        s.roll = 0;
        return;
      }
    }
    s.roll = s.streak = 0;
    advance(s);
  },
  weight: (s, i) => (s.extra[i] < 0 ? 100 : s.extra[i]),
};
