import type { Id } from "../games/index.ts";

export const arcade = {
  sumo: { title: "Sumo Clash", color: "#F5BF5D" },
  blade: { title: "Blade Spin", color: "#063940" },
} as const;
export type ArcadeId = keyof typeof arcade;
export type PlayId = ArcadeId | Id;
export function isArcade(id: string): id is ArcadeId {
  return Object.hasOwn(arcade, id);
}
