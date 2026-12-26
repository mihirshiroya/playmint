import { range } from "../src/games/base.ts";
import { track, safe, spot, portals } from "../src/games/table.ts";
import { resource, gardens } from "../src/games/islands.ts";
const colors = ["#FF534E", "#3482FF", "#FFBE17", "#36CB80"];
const group = (x, y, content, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a})">${content}</g>`;
const path = (d, fill, stroke = "none", w = 0) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (x, y, X, Y, color, w = 3) =>
  path("M" + x + " " + y + "L" + X + " " + Y, "none", color, w);
const circle = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect = (x, y, w, h, r, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const star = (x, y, r, c) =>
  group(
    x,
    y,
    path(
      "M" +
        range(10)
          .map((i) =>
            [Math.sin((i * Math.PI) / 5), -Math.cos((i * Math.PI) / 5)]
              .map((v) => Math.round(v * r * (i % 2 ? 0.49 : 1)))
              .join(" "),
          )
          .join("L") +
        "Z",
      c,
    ),
  );
const hex = (x, y, c) =>
  group(
    x,
    y,
    path(
      "M0 -54L44 -29Q47 -27 47 -23V23Q47 27 44 29L0 54L-44 29Q-47 27 -47 23V-23Q-47 -27 -44 -29Z",
      c,
    ),
  );
function ladder(a, b) {
  const [x, y] = square(a),
    [u, v] = square(b),
    h = Math.hypot(u - x, v - y);
  let d =
    line(-10, 4, -10, h + 4, "#658152", 16) +
    line(17, 4, 17, h + 4, "#658152", 16);
  for (const w of [14, 8, 3]) {
    const c = w === 14 ? "#944119" : w === 8 ? "#FFAB18" : "#FFE789";
    for (const i of [-13, 13]) d += line(i, 0, i, h, c, w);
    for (let j = 10; j < h - 5; j += 29) d += line(-12, j, 12, j, c, w);
  }
  return group(x, y, d, (Math.atan2(x - u, v - y) * 180) / Math.PI);
}
function square(n) {
  const row = Math.floor((n - 1) / 10);
  return [
    (row % 2 ? 9 - ((n - 1) % 10) : (n - 1) % 10) * 100 + 58,
    960 - 100 * row,
  ];
}
function snake(a, b) {
  const [x, y] = square(a),
    [u, v] = square(b),
    h = Math.hypot(u - x, v - y);
  const d = "M0 0 Q60 " + h * 0.22 + " 0 " + h * 0.49 + " T0 " + h;
  const c = a % 2 ? "#D72A63" : "#7044D6";
  let art =
    group(4, 6, path(d, "none", "#69915D", 27)) +
    path(d, "none", "#352447", 25) +
    path(d, "none", c, 20) +
    `<path d="${d}" fill="none" stroke="#FFE6B2" stroke-width="9" stroke-dasharray="7 20"/>`;
  art +=
    line(0, -10, 0, -36, "#FF4057", 5) +
    path("M-7 -40L0 -33L7 -40", "none", "#FF4057", 4) +
    rect(-21, -23, 42, 46, 18, "#352447") +
    rect(-18, -20, 36, 40, 16, c);
  for (const i of [-11, 11])
    art += circle(i, -6, 8, "white") + circle(i, -8, 4, "#191735");
  return group(x, y, art, (Math.atan2(x - u, v - y) * 180) / Math.PI);
}
function ludo(n) {
  const pal = n === 2 ? [colors[0], "#98B3D1", colors[1], "#AFBDCD"] : colors;
  let art = rect(0, 0, 1500, 1500, 0, "#252656");
  for (const i of track)
    art += rect(
      (i % 15) * 100 + 2,
      Math.floor(i / 15) * 100 + 2,
      96,
      96,
      13,
      "#FFFDF1",
    );
  for (const p of range(4)) {
    const c = pal[p];
    let home =
      rect(5, 905, 590, 590, 42, c) +
      rect(33, 933, 534, 534, 48, "#FFFFFF") +
      rect(46, 946, 508, 508, 38, c) +
      rect(70, 970, 460, 460, 55, "url(#light)");
    for (const x of [150, 450])
      for (const y of [1050, 1350])
        home +=
          circle(x, y, 69, c) +
          circle(x, y, 53, "#ffffff") +
          circle(x, y + 3, 46, "#252649") +
          circle(x, y, 42, c) +
          circle(x - 10, y - 12, 9, "#FFFFFF");
    for (const i of [0, 51, 52, 53, 54, 55]) {
      const j = spot(0, i, 4);
      home += rect(
        (j % 15) * 100 + 2,
        Math.floor(j / 15) * 100 + 2,
        96,
        96,
        13,
        c,
      );
    }
    home +=
      path("M600 600L750 750L600 900Z", c, "#242658", 5) +
      path("M130 725L161 750L130 775", "none", "#fff", 12);
    art += group(750, 750, group(-750, -750, home), 90 * p);
  }
  for (const i of safe)
    art += star(
      (i % 15) * 100 + 50,
      Math.floor(i / 15) * 100 + 50,
      37,
      "#2B2E54",
    );
  return (
    group(750, 750, group(-750, -750, art), 90) +
    circle(750, 750, 64, "#252656") +
    star(750, 750, 51, "#FFD844")
  );
}
export function surface(id, g, t, n = 4) {
  let { bed, tile, rim, accent, motif } = t;
  let w = g.w,
    h = g.h,
    art = "";
  const gradient = (name, a, b) =>
    `<linearGradient id="${name}" x1="0%" y1="0%" x2="30%" y2="100%"><stop offset="0%" stop-color="${a}"/><stop offset="100%" stop-color="${b}"/></linearGradient>`;
  const defs =
    gradient("base", bed, rim) +
    gradient("light", "#FFFFFF", tile) +
    gradient("gold", "#FFFBAA", accent) +
    gradient("wood", tile, bed) +
    gradient("hole", rim, bed);
  const sheet = (fill) => rect(0, 0, w * 100, h * 100, 0, fill);
  if (g.map) {
    const { cells, coords, r, near } = g.map;
    const pos = (i) => {
      const [x, y] = coords(i);
      return [(w / 2 + x + y / 2) * 100, (h / 2 + y * 0.866) * 100];
    };
    w = 1 + Math.max(...cells.map((i) => 2 * coords(i)[0] + coords(i)[1]));
    h = 2 * r * 0.866 + 1.16;
    art = sheet("url(#base)");
    for (let j = 0; j < 32; j++)
      art += circle(
        (j * 217) % Math.floor(w * 100),
        (j * 139) % Math.floor(h * 100),
        j % 4 === 0 ? 3 : 1.4,
        accent,
      );
    if (id === "chinese")
      for (const i of cells)
        for (const k of near[i])
          if (k > i) art += line(...pos(i), ...pos(k), "#8FA7D6", 4);
    for (const i of cells) {
      const [x, y, z] = coords(i),
        [X, Y] = pos(i);
      if (id === "chinese") {
        const zone = (
          n === 3 ? [y, x, z, -y, -x, -z] : [y, -y, x, -x, z, -z]
        ).findIndex((v) => v > 4);
        const c =
          zone < 0
            ? "#A3D0FF"
            : [
                colors[0],
                colors[1],
                colors[2],
                colors[3],
                "#C49BFC",
                "#FF91B9",
              ][zone];
        art +=
          circle(X, Y + 4, 40, rim) +
          circle(X, Y, 40, c) +
          circle(X, Y, 32, "url(#hole)") +
          circle(X - 8, Y - 12, 6, "#4768A4");
        continue;
      }
      let c = (x - y + 9) % 3 ? tile : "url(#light)";
      if (id === "hex" && (Math.abs(x) === r || Math.abs(y) === r))
        c = Math.abs(y) === r ? "#FF8772" : "#71C3FF";
      if (id === "market") c = ["#9BEAB3", "#D2BDFF", "#FFDF86"][resource(i)];
      if (id === "havannah" && near[i].length === 3) c = "url(#gold)";
      if (
        (["orbit", "flock"].includes(id) && gardens.includes(i)) ||
        (id === "drift" && i === 24)
      )
        c = "url(#gold)";
      art += hex(X, Y + 4, rim) + hex(X, Y - 1, c);
      if (id === "bloom")
        art += path(
          `M${X - 12} ${Y + 10}q-7 -18 25 -25q3 24 -25 25`,
          "#78B465",
        );
      if (id === "pulse")
        art += group(
          X,
          Y,
          path("M-24 1q12 -14 24 0t24 0", "none", "#40AAC3", 4),
        );
      if (id === "orbit")
        art += circle(X, Y, 31, "none").replace(
          "/>",
          ' stroke="#C18BEF" stroke-width="3"/>',
        );
      if (id === "havannah" && near[i].length === 3) art += star(X, Y, 19, rim);
      if (id === "drift" && i === 24) art += star(X, Y, 26, rim);
    }
  } else if (id === "ludo") art = ludo(n);
  else if (id === "go" || id === "gomoku") {
    art = sheet("url(#wood)");
    for (let y = 0; y < h * 100; y += 17)
      art += path(
        "M0 " + y + " q350 " + 14 * Math.sin(y) + " 700 0t700 0t700 0",
        "none",
        y % 2 ? tile : bed,
        1.8,
      );
    for (let i = 0; i < w; i++) {
      const d = i * 100 + 50,
        end = w * 100 - 50;
      art +=
        line(d, 50, d, end, "#593718", 4) + line(50, d, end, d, "#593718", 4);
    }
    for (const i of [3, (w - 1) / 2, w - 4])
      for (const j of [3, (w - 1) / 2, w - 4])
        art += circle(50 + i * 100, 50 + j * 100, 11, "#473123");
  } else {
    art = sheet("url(#base)");
    for (const i of range(w * h)) {
      const x = i % w,
        y = Math.floor(i / w),
        X = x * 100,
        Y = y * 100,
        odd = (x + y) % 2;
      if (id === "checkers") {
        art += rect(X, Y, 100, 100, 1, odd ? bed : tile);
        for (const j of [12, 33, 51, 85])
          art += group(
            X,
            Y,
            path(
              "M0 " + j + "q45 " + (j % 2 ? 6 : -7) + " 100 0",
              "none",
              odd ? "#703E4F" : "#F4CC9B",
              1.5,
            ),
          );
      } else if (id === "four") {
        art +=
          rect(X, Y, 100, 100, 0, "#376AF2") +
          circle(X + 50, Y + 53, 43, tile) +
          circle(X + 50, Y + 49, 43, rim) +
          circle(X + 50, Y + 51, 39, "url(#hole)");
      } else if (id === "snakes") {
        art += rect(X + 1, Y + 1, 98, 98, 9, odd ? tile : "#B7EDB2");
      } else if (id === "reversi") {
        art += rect(X + 1, Y + 1, 98, 98, 5, odd ? "#128360" : "#168C68");
      } else if (id === "dots") {
        art += rect(X, Y, 100, 100, 0, tile);
        for (const a of [25, 75])
          for (const b of [25, 75]) art += circle(X + a, Y + b, 1.6, bed);
      } else if (id === "sea") {
        art +=
          rect(X + 2, Y + 2, 96, 96, 9, odd ? bed : "#095481") +
          group(X + 50, Y + 50, path("M-19 0q9 -8 19 0t19 0", "none", tile, 5));
      } else {
        const u = id === "ultimate",
          gap = u ? 2 : 4;
        const a = u && x % 3 === 0 ? 7 : gap,
          b = u && y % 3 === 0 ? 7 : gap;
        const width = 100 - a - (u && x % 3 === 2 ? 7 : gap),
          height = 100 - b - (u && y % 3 === 2 ? 7 : gap);
        art +=
          rect(X + a, Y + b + 3, width, height, 11, "#BEA9EE") +
          rect(
            X + a,
            Y + b,
            width,
            height - 2,
            11,
            u && (Math.floor(x / 3) + Math.floor(y / 3)) % 2
              ? "#E4E0FF"
              : "url(#light)",
          );
      }
    }
    if (id === "snakes")
      for (const [a, b] of Object.entries(portals))
        art += +a < b ? ladder(+a, b) : snake(+a, b);
    if (id === "reversi")
      for (const a of [200, 600])
        for (const b of [200, 600]) art += circle(a, b, 6, rim);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(w * 100)} ${Math.round(h * 100)}" preserveAspectRatio="none"><defs>${defs}</defs>${art}</svg>`;
}
