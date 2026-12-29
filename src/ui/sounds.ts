import type { Id } from "../games/index.ts";

// Shared-device play celebrates either seat. A phone with a dedicated player
// reserves the fanfare for its own wins.
export function resultTone(winner: number, seat?: number) {
  if (winner === -1) return "draw";
  return seat && winner !== seat ? "finish" : "win";
}
export function actionTone(id: Id, message: string) {
  if (id === "chess")
    return message.includes("Check")
      ? "reward"
      : message.includes("x")
        ? "capture"
        : message.startsWith("O-O")
          ? "glide"
          : "stone";
  if (/No match|Missed|Overshot/.test(message)) return "miss";
  if (/Claimed|Pair found|Correct!/.test(message)) return "reward";
  if (/Captur|Hit/.test(message)) return "capture";
  switch (id) {
    case "ludo":
      return "hop";
    case "four":
      return "drop";
    case "sea":
      return "water";
    case "memory":
    case "reversi":
      return "flip";
    case "go":
    case "gomoku":
    case "checkers":
      return "stone";
    case "dots":
      return "link";
    case "tic":
    case "ultimate":
      return "turn";
    default:
      return "glide";
  }
}
