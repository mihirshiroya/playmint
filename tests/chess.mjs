import test from "node:test";
import assert from "node:assert/strict";
import { start, move } from "../src/games/base.ts";
import {
  chess,
  chessPosition,
  fromSquare,
  toSquare,
  square,
  promotion,
  chessChoice,
} from "../src/games/chess.ts";
const notation = (a) =>
  square(fromSquare(a)) + square(toSquare(a)) + (promotion(a) ?? "");
const actions = (s) => chess.moves(s).map(notation);
const find = (s, text) => chess.moves(s).find((a) => notation(a) === text);
const play = (moves, s = start(chess)) =>
  moves.split(" ").reduce((p, text) => {
    const a = find(p, text);
    assert.notEqual(a, undefined, text);
    return move(chess, p, a);
  }, s);
const setup = (fen) => start(chessPosition(fen));
test("opening position has 20 moves and 400 replies, illegal input cannot touch state", () => {
  const s = start(chess);
  assert.equal(chess.moves(s).length, 20);
  assert.equal(
    chess
      .moves(s)
      .reduce((n, a) => n + chess.moves(move(chess, s, a)).length, 0),
    400,
  );
  for (const a of [-1, 111111, Infinity, NaN, find(s, "e2e4") + 4096])
    assert.equal(move(chess, s, a), s);
  assert.equal(s.b.filter(Boolean).length, 32);
});
test("known tactical position has 48 legal moves and 2039 replies (Kiwipete)", () => {
  const s = setup(
    "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
  );
  assert.equal(chess.moves(s).length, 48);
  assert.equal(
    chess
      .moves(s)
      .reduce((n, a) => n + chess.moves(move(chess, s, a)).length, 0),
    2039,
  );
});
test("both castles move the rook, cannot cross check or regain lost rights", () => {
  const s = setup("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  const end = play("e1g1 e8c8", s);
  assert.deepEqual(end.b.slice(60), [0, 4, 6, 0]);
  assert.deepEqual(end.b.slice(0, 5), [0, 0, 12, 10, 0]);
  assert.deepEqual(end.chess.notation, ["O-O", "O-O-O"]);
  assert.ok(!actions(play("h1h2 a8a7 h2h1 a7a8", s)).includes("e1g1"));
  assert.ok(
    !actions(setup("k4r2/8/8/8/8/8/8/4K2R w K - 0 1")).includes("e1g1"),
  );
});
test("en passant removes the adjacent pawn and expires immediately", () => {
  const s = play("e2e4 a7a6 e4e5 d7d5");
  const after = play("e5d6", s);
  assert.equal(after.b[27], 0);
  assert.equal(after.b[19], 1);
  assert.deepEqual(after.chess.captured, [7]);
  assert.equal(s.b[27], 7);
  assert.ok(!actions(play("b2b3 a6a5", s)).includes("e5d6"));
  assert.ok(
    !actions(setup("k7/8/8/4KPpr/8/8/8/8 w - g6 0 2")).includes("f5g6"),
  );
});
test("promotions and underpromotions are separate legal actions", () => {
  const s = setup("7k/P7/8/8/8/8/8/7K w - - 0 1");
  for (const [piece, code] of [
    ["q", 5],
    ["r", 4],
    ["b", 3],
    ["n", 2],
  ])
    assert.equal(play("a7a8" + piece, s).b[0], code);
  assert.equal(find(s, "a7a8"), undefined);
  assert.equal(play("a2a1n", setup("7k/8/8/8/8/8/p7/7K b - - 0 1")).b[56], 8);
});
test("pins, check evasion and checkmate", () => {
  assert.equal(
    find(setup("k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1"), "e2a2"),
    undefined,
  );
  const s = play("f2f3 e7e5 g2g4");
  for (const level of ["Beginner", "Moderate", "Expert"]) {
    const a = chessChoice(s, () => 0.25, level);
    assert.equal(notation(a), "d8h4");
    const end = move(chess, s, a);
    assert.equal(end.winner, 2);
    assert.deepEqual(chess.moves(end), []);
    assert.equal(end.chess.checked, 60);
    assert.match(end.message, /Qh4# · Checkmate/);
  }
  const check = play("e2e4 d7d5 f1b5");
  assert.equal(check.chess.checked, 4);
  assert.equal(find(check, "a7a6"), undefined);
});
test("stalemate, insufficient material, 50 moves and repetition are draws", () => {
  for (const [s, reason] of [
    [setup("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"), "Stalemate"],
    [setup("7k/8/8/8/8/8/8/K1B5 w - - 0 1"), "Insufficient material"],
    [play("a1b1", setup("7k/8/8/8/8/8/8/R3K3 w - - 99 51")), "50-move rule"],
    [play("g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8"), "Threefold repetition"],
  ]) {
    assert.equal(s.winner, -1);
    assert.ok(s.message.includes(reason));
  }
});

import { room, enter, replay } from "../src/network/session.ts";
test("two phones agree on captures and knight underpromotion and reject forged or stale moves", () => {
  const host = room("chess");
  let guest = enter(host.join());
  assert.equal(host.play(1, 0, 0), undefined);
  for (const text of "a2a4 h7h5 a4a5 h5h4 a5a6 h4h3 a6b7 h3g2 b7a8n".split(
    " ",
  )) {
    const a = find(guest.state, text);
    const { event, frame } = host.play(guest.state.turn, guest.revision, a);
    assert.equal(host.play(frame.state.turn, guest.revision, a), undefined);
    guest = replay(guest, JSON.parse(JSON.stringify(event)));
    assert.deepEqual(guest, frame);
  }
  assert.equal(guest.state.b[0], 2);
  assert.deepEqual(guest.state.chess.captured, [7, 1, 10]);
});
import { RESIGN } from "../src/games/base.ts";
test("only the active seat can resign and both phones end the match", () => {
  const host = room("chess"),
    guest = enter(host.join());
  assert.equal(host.play(2, 0, RESIGN), undefined);
  const { frame, event } = host.play(1, 0, RESIGN);
  assert.equal(frame.state.winner, 2);
  assert.deepEqual(replay(guest, event), frame);
  assert.equal(host.play(1, 1, RESIGN), undefined);
});
