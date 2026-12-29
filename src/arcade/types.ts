import type { Difficulty } from "../games/ai";
export type ArcadeSound =
  | "throw"
  | "wood"
  | "clang"
  | "slice"
  | "rush"
  | "slam"
  | "gong"
  | "tap"
  | "reward"
  | "miss"
  | "turn";
export type ArcadeProps = {
  net?: ArcadeNet;
  names: [string, string];
  mode: "solo" | "ai" | "local2";
  difficulty: Difficulty;
  motion: boolean;
  paused: boolean;
  cue: (sound: ArcadeSound) => void;
  finish: (winner: 1 | 2 | -1, summary: string) => void;
};
export type ArcadeNet = {
  seat: 1 | 2;
  send: (message: Record<string, unknown>) => void;
  subscribe: (
    listener: (message: Record<string, unknown>) => void,
  ) => () => void;
};
