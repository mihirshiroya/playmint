import { advance, blank, range, score, type Game, type State } from "./base.ts";

export const faces = ["🍓", "🚀", "🌈", "🐙", "🥑", "⚡", "🦋", "🍉"];
export const memory: Game = {
  title: "Memory Match",
  w: 4,
  h: 4,
  multi: true,
  help: "Flip two cards. Match their symbols to keep the pair and play again. A miss stays visible until the next player flips a card. Most pairs wins.",
  setup(s, rng) {
    const deck = range(16).map((i) => 1 + (i % 8));
    for (let i = 15; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    s.deck = deck;
    s.extra = blank(s.n);
    s.open = [];
  },
  moves: (s) => range(16).filter((i) => !s.b[i] && i !== s.target),
  play(s, i) {
    const value = s.deck![i];
    s.known = (s.known ?? []).slice();
    s.known[i] = value;
    if (s.target < 0) {
      s.open = [i];
      s.target = i;
      s.message = "Find the matching card";
      return;
    }
    const first = s.target;
    s.target = -1;
    if (s.deck![first] === value) {
      s.b[first] = s.b[i] = s.turn;
      s.extra[s.turn - 1]++;
      s.open = [];
      s.message = "Pair found! Play again";
      if (s.b.every(Boolean)) score(s, s.extra);
    } else {
      s.open = [first, i];
      s.message = "No match";
      advance(s);
    }
  },
  // Only remember cards that have already been shown.
  weight(s, i) {
    const known = s.known ?? [];
    if (!known[i]) return 1;
    if (s.target >= 0) return known[i] === known[s.target] ? 3 : 0;
    return known.some((v, k) => k !== i && v === known[i] && !s.b[k]) ? 2 : 0;
  },
};
export function problem(s: State) {
  let seed = s.quiz!.seed + s.quiz!.round * 7919;
  const pick = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const op = pick(4),
    x = 2 + pick(op >= 2 ? 11 : 39),
    y = 2 + pick(op >= 2 ? 11 : 29);
  const a = [x, x + y, x, x * y][op],
    answer = [x + y, x, x * y, x][op];
  const choices = [answer];
  for (let i = 1; choices.length < 4; i++) {
    const v = answer + (pick(2) ? 1 : -1) * i;
    choices.push(v < 0 ? answer + i : v);
  }
  const correct = pick(4);
  [choices[0], choices[correct]] = [choices[correct], choices[0]];
  return {
    prompt: a + " " + ["+", "−", "×", "÷"][op] + " " + y,
    choices,
    correct,
    answer,
  };
}
export const math: Game = {
  title: "Quick Math",
  w: 2,
  h: 2,
  multi: true,
  help: "Choose the correct answer. Each player gets six questions and earns one point per correct answer. Highest score wins.",
  setup(s, rng) {
    s.quiz = { seed: Math.floor(rng() * 4294967296), round: 0 };
    s.extra = blank(s.n);
  },
  moves: () => range(4),
  play(s, i) {
    const q = problem(s),
      right = i === q.correct;
    if (right) s.extra[s.turn - 1]++;
    const result =
      (right ? "Correct! " : "Missed · ") + q.prompt + " = " + q.answer;
    s.quiz = { ...s.quiz!, round: s.quiz!.round + 1 };
    if (s.quiz.round === s.n * 6) {
      score(s, s.extra);
      s.message = result + " · " + s.message;
    } else {
      advance(s);
      s.message = result;
    }
  },
  weight: (s, i) => (i === problem(s).correct ? 0.045 : 0),
};
