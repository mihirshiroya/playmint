import { games, type Id } from "../games/index.ts";
import { move, start, type State } from "../games/base.ts";
export const port = 43521;
export function localAddress(ip: string) {
  const parts = ip.split(".");
  if (
    parts.length !== 4 ||
    parts.some(
      (x) => !/^\d{1,3}$/.test(x) || Number(x) > 255 || String(Number(x)) !== x,
    )
  )
    return false;
  const [a, b] = parts.map(Number);
  return (
    a === 10 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 169 && b === 254)
  );
}
// ASCII frames avoid splitting a multi-byte name across socket reads.
export function encode(msg: unknown) {
  return (
    JSON.stringify(msg).replace(
      /[^\x20-\x7e]/g,
      (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
    ) + "\n"
  );
}
export function reader(accept: (msg: Record<string, unknown>) => void) {
  let buffer = "";
  return (chunk: string) => {
    buffer += chunk;
    if (buffer.length > 32768) throw Error("Frame too large");
    while (buffer.includes("\n")) {
      const end = buffer.indexOf("\n"),
        msg = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (!msg || typeof msg !== "object" || Array.isArray(msg))
        throw Error("Bad frame");
      accept(msg);
    }
  };
}
export type Frame = {
  id: Id;
  state: State;
  revision: number;
  action: number | null;
};
export type Link = Frame & { seat: number; send: (action: number) => void };
export function room(id: Id) {
  const g = games[id];
  let state = start(g),
    revision = 0;
  return {
    initial: () => ({ id, state, revision, action: null }),
    join: () => ({
      id,
      seed: state.quiz?.seed,
      own: id === "sea" ? state.fleets[1] : undefined,
    }),
    play(seat: number, rev: unknown, action: unknown) {
      if (rev !== revision || state.turn !== seat || typeof action !== "number")
        return;
      const roll = Math.floor(Math.random() * 6);
      const next = move(g, state, action, () => roll / 6);
      if (next === state) return;
      state = next;
      revision++;
      return {
        frame: { id, state, revision, action },
        event: {
          revision,
          action,
          roll,
          face: state.deck?.[action],
          hit: id === "sea" ? state.b[action] === 2 : undefined,
        },
      };
    },
  };
}
export function enter(msg: Record<string, unknown>): Frame {
  if (typeof msg.id !== "string" || !Object.hasOwn(games, msg.id))
    throw Error("Unknown board");
  const id = msg.id as Id,
    state = start(games[id]);
  if (id === "memory") state.deck = Array(16).fill(0);
  if (id === "math") {
    const seed = msg.seed;
    if (
      typeof seed !== "number" ||
      !Number.isInteger(seed) ||
      seed < 0 ||
      seed >= 4294967296
    )
      throw Error("Invalid quiz");
    state.quiz = { seed, round: 0 };
  }
  if (id === "sea") {
    const own = msg.own;
    if (
      !Array.isArray(own) ||
      own.length !== 100 ||
      own.some((x) => x !== 0 && x !== 1) ||
      own.filter(Boolean).length !== 17
    )
      throw Error("Invalid fleet");
    state.fleets = [Array(100).fill(0), own];
  }
  return { id, state, revision: 0, action: null };
}
export function replay(frame: Frame, event: Record<string, unknown>): Frame {
  const { revision, action, roll, hit } = event;
  let { state, id } = frame;
  if (
    revision !== frame.revision + 1 ||
    typeof action !== "number" ||
    typeof roll !== "number" ||
    !Number.isInteger(roll) ||
    roll < 0 ||
    roll > 5
  )
    throw Error("Invalid turn");
  if (id === "sea" && state.turn === 2) {
    if (
      !Number.isInteger(action) ||
      action < 0 ||
      action > 99 ||
      typeof hit !== "boolean"
    )
      throw Error("Invalid shot");
    const known = state.fleets[0].slice();
    known[action] = Number(hit);
    state = { ...state, fleets: [known, state.fleets[1]] };
  }
  if (id === "memory") {
    const face = event.face;
    if (
      typeof face !== "number" ||
      !Number.isInteger(face) ||
      face < 1 ||
      face > 8 ||
      !games.memory.moves(state).includes(action)
    )
      throw Error("Invalid reveal");
    const deck = state.deck!.slice();
    if (deck[action] && deck[action] !== face) throw Error("Changed card");
    deck[action] = face;
    state = { ...state, deck };
  }
  const next = move(games[id], state, action, () => roll / 6);
  if (next === state) throw Error("Illegal turn");
  return { id, state: next, revision, action };
}
