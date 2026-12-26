import { advance, blank, range, score, type State } from "./base.ts";
import { grid, tiles, pack, from, to } from "./axial.ts";
export const island = grid(3);
const { cells, near, rays, edge } = island;
export const gardens = [10, 26, 36];
const seats = (s: State) => range(s.n).map((i) => i + 1);
const count = (s: State, p: number) => s.b.filter((x) => x === p).length;
const between = (a: number, b: number) =>
  near[a].find((j) => near[j].includes(b) && rays[j][rays[a].indexOf(j)] === b);
function duel(s: State) {
  s.extra = [0, 0];
  for (const i of cells) {
    const y = island.coords(i)[1];
    if (Math.abs(y) >= 2) s.b[i] = y > 0 ? 1 : 2;
  }
}
function status(s: State) {
  s.message = "Points  " + s.extra.join("  ·  ");
}
function finish(s: State, max: number, moves: (s: State) => number[]) {
  if (++s.streak >= max) score(s, s.extra);
  else {
    advance(s);
    if (!moves(s).length) score(s, s.extra);
    else status(s);
  }
}
function shove(s: State) {
  return cells.flatMap((a) =>
    s.b[a] !== s.turn
      ? []
      : rays[a].flatMap((b, d) => {
          if (b < 0 || s.b[b] === s.turn) return [];
          if (!s.b[b]) return [pack(a, b)];
          const c = rays[b][d];
          return (c < 0 || !s.b[c]) &&
            near[a].filter((j) => s.b[j] === s.turn).length >= 2
            ? [pack(a, b)]
            : [];
        }),
  );
}
export const drift = tiles(island, {
  title: "Cliff Drift",
  pair: true,
  help: "Step one marble. With two friendly neighbors, bump a rival one space into a gap or off the cliff. Score 3 per ejection and 1 for holding the center each turn. Highest after 36 turns wins.",
  setup: duel,
  moves: shove,
  play(s, m) {
    const a = from(m),
      b = to(m);
    if (s.b[b]) {
      const c = rays[b][rays[a].indexOf(b)];
      if (c < 0) s.extra[s.turn - 1] += 3;
      else s.b[c] = s.b[b];
    }
    s.b[a] = 0;
    s.b[b] = s.turn;
    s.last = b;
    if (s.b[24] === s.turn) s.extra[s.turn - 1]++;
    finish(s, 36, shove);
  },
  weight(s, m) {
    const a = from(m),
      b = to(m);
    const push = s.b[b] ? (rays[b][rays[a].indexOf(b)] < 0 ? 16 : 4) : 0;
    const center = b === 24 ? 12 : a === 24 ? -10 : 0;
    return push + center - Math.max(...island.coords(b).map(Math.abs));
  },
});
function leap(s: State) {
  return cells.flatMap((a) =>
    s.b[a] !== s.turn
      ? []
      : rays[a].flatMap((j, d) => {
          if (j < 0) return [];
          const b = s.b[j] ? rays[j][d] : j;
          return b >= 0 && !s.b[b] ? [pack(a, b)] : [];
        }),
  );
}
export const orbit = tiles(island, {
  title: "Halo Springs",
  pair: true,
  help: "Step or leap over one ring. A jumped ring changes to your color. Land on a gold spring for a point. Most points after 24 turns wins.",
  setup: duel,
  moves: leap,
  play(s, m) {
    const a = from(m),
      b = to(m),
      j = between(a, b);
    if (j !== undefined) s.b[j] = s.turn;
    s.b[a] = 0;
    s.b[b] = s.turn;
    s.last = b;
    if (gardens.includes(b)) s.extra[s.turn - 1]++;
    finish(s, 24, leap);
  },
  weight: (s, m) =>
    (gardens.includes(to(m)) ? 5 : 0) +
    (s.b[between(from(m), to(m)) ?? -1] === 3 - s.turn ? 2 : 0),
});
const empty = (s: State) => cells.filter((i) => !s.b[i]);
function harvest(s: State) {
  return seats(s).map((p) =>
    cells.reduce(
      (sum, i) =>
        sum +
        Number(
          s.b[i] === p && near[i].filter((j) => s.b[j] === p).length === 2,
        ),
      0,
    ),
  );
}
export const bloom = tiles(island, {
  title: "Firefly Garden",
  multi: true,
  help: "Place one firefly. Each firefly with exactly two friendly neighbors glows for a point. Highest score on a full board wins.",
  moves: empty,
  play(s, i) {
    s.b[i] = s.turn;
    s.extra = harvest(s);
    if (empty(s).length) {
      status(s);
      advance(s);
    } else score(s, s.extra);
  },
  weight(s, i) {
    const copy = { ...s, b: s.b.slice() };
    copy.b[i] = s.turn;
    return harvest(copy)[s.turn - 1];
  },
});
function row(b: number[], i: number, p: number) {
  return [0, 1, 2].some((d) => {
    let length = 1;
    for (const dir of [d, d + 3]) {
      let j = i;
      while ((j = rays[j][dir]) >= 0 && b[j] === p) length++;
    }
    return length >= 4;
  });
}
export const pulse = tiles(island, {
  title: "Tide Shift",
  help: "Tap an empty cell to place a stone. Every adjacent rival slides outward one step if clear. Form four in a line after the tide. Simultaneous lines draw.",
  moves: empty,
  play(s, i) {
    s.b[i] = s.turn;
    rays[i].forEach((j, d) => {
      if (j < 0 || s.b[j] !== 3 - s.turn) return;
      const k = rays[j][d];
      if (k >= 0 && !s.b[k]) {
        s.b[k] = s.b[j];
        s.b[j] = 0;
      }
    });
    const won = seats(s).filter((p) =>
      cells.some((j) => s.b[j] === p && row(s.b, j, p)),
    );
    if (won.length) s.winner = won.length === 2 ? -1 : won[0];
    else if (!empty(s).length) s.winner = -1;
    else advance(s);
  },
  weight: (s, i) =>
    row(s.b, i, s.turn) ? 100 : near[i].filter((j) => s.b[j] === s.turn).length,
});
export function resource(i: number) {
  const [x, y] = island.coords(i);
  return (x - y + 9) % 3;
}
function value(s: State, i: number) {
  const stock = s.shots[s.turn - 1];
  const p = s.turn;
  return (
    1 +
    Number(near[i].some((j) => s.b[j] === p)) +
    (stock[(resource(i) + 1) % 3] && stock[(resource(i) + 2) % 3] ? 4 : 0)
  );
}
export const market = tiles(island, {
  title: "Harbor Guilds",
  multi: true,
  help: "Claim a port for 1 coin, plus 1 beside your guild. Collect wood, ore and grain (W, O, G) to sell a set for 4 more. Most coins wins.",
  setup(s) {
    s.extra = blank(s.n);
    s.shots = seats(s).map(() => blank(3));
  },
  moves: empty,
  play(s, i) {
    const p = s.turn - 1;
    s.shots = s.shots.map((a) => a.slice());
    const stock = s.shots[p];
    s.extra[p] += value(s, i);
    stock[resource(i)]++;
    if (stock.every(Boolean)) s.shots[p] = stock.map((n) => n - 1);
    s.b[i] = s.turn;
    if (!empty(s).length) score(s, s.extra);
    else {
      advance(s);
      status(s);
      s.message += " · W/O/G  " + s.shots[s.turn - 1].join("/");
    }
  },
  weight: (s, i) => value(s, i),
});
function split(s: State) {
  return cells.flatMap((a) =>
    s.b[a] === s.turn && s.extra[a] > 1
      ? near[a].filter((b) => !s.b[b]).map((b) => pack(a, b))
      : [],
  );
}
export const flock = tiles(island, {
  title: "Cloud Flocks",
  multi: true,
  pair: true,
  help: "Choose a stack and send half to a neighboring gap. Gold meadows count triple. Blocked seats skip. Most pasture points wins.",
  setup(s) {
    s.extra = blank(s.b.length);
    const corners = edge.filter((i) => near[i].length === 3);
    const starts = s.n === 2 ? [0, 5] : s.n === 3 ? [0, 3, 4] : [0, 1, 4, 5];
    starts.forEach((k, p) => {
      s.b[corners[k]] = p + 1;
      s.extra[corners[k]] = 16;
    });
  },
  moves: split,
  play(s, m) {
    const a = from(m),
      b = to(m);
    s.extra[b] = Math.floor(s.extra[a] / 2);
    s.extra[a] -= s.extra[b];
    s.b[b] = s.turn;
    s.last = b;
    for (let j = 0; j < s.n; j++) {
      advance(s);
      if (split(s).length) return;
    }
    score(
      s,
      seats(s).map(
        (p) => count(s, p) + 2 * gardens.filter((i) => s.b[i] === p).length,
      ),
    );
  },
  weight: (_, m) => (gardens.includes(to(m)) ? 10 : near[to(m)].length),
});
export const originals = { drift, orbit, bloom, pulse, market, flock };
