import { advance, range, step, type Game, type State } from "./base.ts";
export const axes = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];
export function grid(r: number, shape: "disk" | "star" | "diamond" = "disk") {
  const w = 2 * r + 1;
  function coords(i: number) {
    const x = (i % w) - r,
      y = Math.floor(i / w) - r;
    return [x, y, -x - y];
  }
  const cells = range(w * w).filter((i) => {
    const a = coords(i).map(Math.abs);
    return (
      shape === "diamond" ||
      (shape === "star"
        ? a.filter((v) => v <= 4).length >= 2 && Math.max(...a) <= 8
        : Math.max(...a) <= r)
    );
  });
  const inside = new Set(cells);
  const rays = range(w * w).map((i) =>
    axes.map(([dx, dy]) => {
      const j = step(i, w, w, dx, dy);
      return inside.has(j) ? j : -1;
    }),
  );
  const near = rays.map((row) => row.filter((i) => i >= 0));
  const edge = cells.filter((i) => near[i].length < 6);
  return { w, h: w, r, shape, cells, coords, near, rays, edge };
}
export type Grid = ReturnType<typeof grid>;
export type TileGame = Game & { map: Grid; pair?: boolean };
export function tiles(
  map: Grid,
  settings: Omit<TileGame, "w" | "h" | "map">,
): TileGame {
  return { ...settings, map, w: map.w, h: map.h };
}
function flood(map: Grid, seeds: number[], allow: (i: number) => boolean) {
  const seen = new Set(seeds.filter(allow));
  for (const i of seen)
    for (const j of map.near[i]) if (!seen.has(j) && allow(j)) seen.add(j);
  return seen;
}
export const diamond = grid(5, "diamond"),
  disk = grid(4);
function win(map: Grid, b: number[], i: number, p: number) {
  const group = flood(map, [i], (j) => b[j] === p);
  if (map === diamond) {
    const ends = new Set(
      Array.from(group, (j) => map.coords(j)[p === 1 ? 1 : 0]),
    );
    return ends.has(-map.r) && ends.has(map.r) ? "Connection" : "";
  }
  const edges = new Set<number>();
  let corners = 0;
  for (const j of group) {
    const a = map.coords(j);
    if (map.near[j].length === 3) corners++;
    else
      a.forEach((v, k) => {
        if (Math.abs(v) === map.r) edges.add(k * 2 + Number(v > 0));
      });
  }
  if (corners >= 2) return "Bridge";
  if (edges.size >= 3) return "Fork";
  if (group.size >= 6) {
    // A ring can also enclose a stone of its own colour.
    const outside = flood(map, map.edge, (j) => !group.has(j));
    if (
      map.cells.some(
        (j) =>
          !outside.has(j) &&
          (!group.has(j) ||
            (map.near[j].length === 6 &&
              map.near[j].every((k) => group.has(k)))),
      )
    )
      return "Ring";
  }
  return "";
}
function connect(map: Grid, title: string, help: string) {
  return tiles(map, {
    title,
    help,
    moves: (s) => map.cells.filter((i) => !s.b[i]),
    play(s, i) {
      s.b[i] = s.turn;
      s.message = win(map, s.b, i, s.turn);
      if (s.message) s.winner = s.turn;
      else if (map.cells.every((j) => s.b[j])) s.winner = -1;
      else advance(s);
    },
    weight(s, i) {
      const b = s.b.slice();
      for (const p of [s.turn, 3 - s.turn]) {
        b[i] = p;
        if (win(map, b, i, p)) return p === s.turn ? 200 : 100;
      }
      return (
        map.near[i].filter((j) => s.b[j] === s.turn).length +
        map.near[i].length * 0.1
      );
    },
  });
}
export const hex = connect(
  diamond,
  "Hex",
  "Link your two edges with neighboring stones. × connects top to bottom. ○ connects left to right.",
);
export const havannah = connect(
  disk,
  "Havannah",
  "Link two corners, reach three sides excluding corners, or form a ring around at least one space.",
);
export const star = grid(8, "star");
export const pack = (a: number, b: number) => a * 512 + b;
export const from = (m: number) => Math.floor(m / 512);
export const to = (m: number) => m % 512;
export function progress(i: number, p: number, n: number) {
  const [x, y, z] = star.coords(i);
  return (n === 3 ? [y, x, z] : [y, -y, x, -x])[p - 1];
}
function hops(s: State, i: number) {
  const seen = new Set([i]);
  for (const j of seen)
    star.rays[j].forEach((k, d) => {
      if (k < 0 || k === i || !s.b[k]) return;
      const l = star.rays[k][d];
      if (l >= 0 && !s.b[l]) seen.add(l);
    });
  seen.delete(i);
  for (const j of star.near[i]) if (!s.b[j]) seen.add(j);
  return Array.from(seen, (j) => pack(i, j));
}
export const chinese = tiles(star, {
  title: "Chinese Checkers",
  multi: true,
  pair: true,
  help: "Choose a marble, then a highlighted step or jump destination. Chain jumps in one tap. Fill the opposite camp with all ten marbles. Blocked seats skip. A third occurrence draws.",
  setup(s) {
    for (const i of star.cells)
      for (let p = 1; p <= s.n; p++) if (progress(i, p, s.n) < -4) s.b[i] = p;
    s.history = [s.turn + s.b.join("")];
  },
  moves: (s) =>
    star.cells.flatMap((i) => (s.b[i] === s.turn ? hops(s, i) : [])),
  play(s, m) {
    const i = to(m);
    s.b[from(m)] = 0;
    s.b[i] = s.turn;
    s.last = i;
    if (
      star.cells.every((j) => s.b[j] !== s.turn || progress(j, s.turn, s.n) > 4)
    )
      s.winner = s.turn;
    else {
      for (let n = 0; n < s.n; n++) {
        advance(s);
        if (chinese.moves(s).length) break;
        if (n === s.n - 1) s.winner = -1;
      }
      const key = s.turn + s.b.join("");
      s.history = [...s.history, key];
      if (s.history.filter((v) => v === key).length >= 3) s.winner = -1;
    }
  },
  weight(s, m) {
    const dist = (i: number) => progress(i, s.turn, s.n);
    return (
      (dist(to(m)) - dist(from(m))) * 5 -
      dist(from(m)) +
      (dist(to(m)) > 4 ? 15 : 0) -
      (dist(from(m)) > 4 ? 15 : 0)
    );
  },
});
