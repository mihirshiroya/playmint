import { Chess, SQUARES, type Move, type PieceSymbol } from "chess.js";
import type { Game, State } from "./base.ts";
import type { Difficulty } from "./ai.ts";

export type ChessState = {
  fen: string;
  notation: string[];
  captured: number[];
  checked: number;
};
export const pieceNames = ["pawn", "knight", "bishop", "rook", "queen", "king"];
const symbols = "pnbrqk";
export const promotions = ["q", "r", "b", "n"] as const;
export const square = (i: number) => SQUARES[i];
export const kind = (code: number) => (code - 1) % 6;
export const side = (code: number) => (code === 0 ? 0 : code > 6 ? 2 : 1);
const codeFor = (piece: PieceSymbol, black: boolean) =>
  symbols.indexOf(piece) + 1 + (black ? 6 : 0);

// A8 is index 0. The upper bits disambiguate the four promotions so a move
// is a single validated action on both phones.
export function encodeMove(m: Move) {
  const promo = m.promotion
    ? promotions.findIndex((x) => x === m.promotion) + 1
    : 0;
  return SQUARES.indexOf(m.from) * 64 + SQUARES.indexOf(m.to) + 4096 * promo;
}
export const fromSquare = (a: number) => Math.floor(a / 64) % 64;
export const toSquare = (a: number) => a % 64;
export const promotion = (a: number) => promotions[Math.floor(a / 4096) - 1];
function position(s: State, board: Chess, m?: Move) {
  const fen = board.fen();
  // Repetition depends on the side to move, castling rights and a legally
  // available en passant capture, but not on the halfmove or move counters.
  const key = fen.split(" ").slice(0, 4).join(" ");
  s.history = m ? [...s.history, key] : [key];
  s.b = board
    .board()
    .flat()
    .map((p) => (p ? codeFor(p.type, p.color === "b") : 0));
  s.turn = board.turn() === "w" ? 1 : 2;
  const checked = board.isCheck()
    ? s.b.indexOf(codeFor("k", s.turn === 2))
    : -1;
  const captured = m ? [...s.chess!.captured] : [];
  if (m?.captured) captured.push(codeFor(m.captured, m.color === "w"));
  s.chess = {
    fen,
    checked,
    captured,
    notation: m ? [...s.chess!.notation, m.san] : [],
  };
  const end = board.isCheckmate()
    ? "Checkmate"
    : board.isStalemate()
      ? "Stalemate"
      : board.isInsufficientMaterial()
        ? "Insufficient material"
        : board.isDrawByFiftyMoves()
          ? "50-move rule"
          : s.history.filter((h) => h === key).length >= 3
            ? "Threefold repetition"
            : "";
  if (end) s.winner = end === "Checkmate" ? 3 - s.turn : -1;
  const status = end || (checked !== -1 ? "Check" : "");
  s.message = [m?.san, status].filter(Boolean).join(" · ");
}
// Also permits setting up known test and analysis positions.
export function chessPosition(fen?: string): Game {
  return {
    title: "Chess",
    w: 8,
    h: 8,
    help: "Checkmate the opposing king. Tap a piece, then a marked square. To castle, move the king two squares. Capture en passant on the next move only. Choose a queen, rook, bishop or knight when promoting. Stalemate, insufficient material, threefold repetition and 50 moves without a pawn move or capture draw automatically.",
    setup(s) {
      position(s, new Chess(fen));
    },
    resign(s) {
      return {
        ...s,
        winner: 3 - s.turn,
        message: (s.turn === 1 ? "White" : "Black") + " resigned",
      };
    },
    moves(s) {
      return s.winner
        ? []
        : new Chess(s.chess!.fen).moves({ verbose: true }).map(encodeMove);
    },
    play(s, action) {
      const board = new Chess(s.chess!.fen);
      const m = board.move({
        from: square(fromSquare(action)),
        to: square(toSquare(action)),
        promotion: promotion(action),
      });
      position(s, board, m);
    },
  };
}
export const chess = chessPosition();

const value = { p: 100, n: 315, b: 330, r: 500, q: 900, k: 0 };
const center = (i: number) =>
  7 - Math.abs((i % 8) - 3.5) - Math.abs(Math.floor(i / 8) - 3.5);
function activity(m: Move) {
  const to = SQUARES.indexOf(m.to),
    from = SQUARES.indexOf(m.from);
  if (m.isKingsideCastle() || m.isQueensideCastle()) return 70;
  if (m.piece === "k") return -30;
  const advance = m.color === "w" ? 7 - Math.floor(to / 8) : Math.floor(to / 8);
  const development = m.piece === "n" || m.piece === "b";
  return (
    (center(to) - center(from)) * (development ? 9 : 4) +
    (m.piece === "p" ? advance * advance * 1.7 : 0) +
    (development && (from < 8 || from >= 56) ? 16 : 0)
  );
}
export function chessChoice(s: State, rng: () => number, level: Difficulty) {
  const board = new Chess(s.chess!.fen);
  const moves = board.moves({ verbose: true });
  const mate = moves.find((m) => m.san.endsWith("#"));
  if (mate) return encodeMove(mate);
  const expert = level === "Expert",
    beginner = level === "Beginner";
  const exposed =
    !beginner && !expert
      ? SQUARES.filter(
          (sq) =>
            board.get(sq)?.color === board.turn() &&
            board.isAttacked(sq, board.turn() === "w" ? "b" : "w"),
        )
      : [];
  const scores = moves
    .map((m) => {
      const after = new Chess(m.after);

      const gain =
        (m.captured ? value[m.captured] : 0) +
        (m.promotion ? value[m.promotion] - 100 : 0);
      let danger = 0;
      for (const sq of [m.to, ...exposed]) {
        const own = after.get(sq);
        if (own?.color !== m.color || !after.isAttacked(sq, after.turn()))
          continue;
        const attacker = after.isAttacked(sq, m.color)
          ? Math.min(
              ...after
                .attackers(sq, after.turn())
                .map((a) => value[after.get(a)!.type]),
            )
          : 0;
        danger = Math.max(danger, value[own.type] - attacker);
      }
      if (expert) {
        // Consider every immediate mate and the most valuable capture available
        // in reply, including pieces left undefended elsewhere.
        const replies = after.moves();
        if (replies.some((r) => r.endsWith("#"))) return { m, score: -100000 };
        if (!replies.length || after.isInsufficientMaterial())
          return { m, score: 0 };
        danger = 0;
        for (const r of replies) {
          const dest = r.match(/x([a-h][1-8])/);
          if (!dest) continue;
          const sq = dest[1] as Move["to"];
          const attacker =
            r[0] === r[0].toUpperCase()
              ? (r[0].toLowerCase() as PieceSymbol)
              : "p";
          const loss = value[after.get(sq)?.type ?? "p"];
          danger = Math.max(
            danger,
            loss - (after.isAttacked(sq, m.color) ? value[attacker] : 0),
          );
        }
      }
      const score =
        gain -
        danger * (beginner ? 0.2 : expert ? 1 : 0.78) +
        activity(m) +
        (m.san.endsWith("+") ? 24 : 0) +
        rng() * (beginner ? 180 : expert ? 10 : 48);
      return { m, score };
    })
    .sort((a, b) => b.score - a.score);
  const vary = beginner ? 0.36 : expert ? 0 : 0.12;
  const pick =
    rng() < vary
      ? Math.floor(rng() * Math.min(scores.length, beginner ? 10 : 4))
      : 0;
  return encodeMove(scores[pick].m);
}
