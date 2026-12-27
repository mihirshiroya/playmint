export const modes = ["solo", "ai", "local2", "local3", "local4"] as const;
export type Mode = (typeof modes)[number];
export type SeatNumber = 1 | 2 | 3 | 4;
export type Seat = {
  number: SeatNumber;
  control: "human" | "computer";
  name: string;
};
export type Draft = {
  difficulty?: import("../games/ai.ts").Difficulty;
  mode: Mode;
  characters?: readonly number[];
  names: readonly [string, string, string, string];
};
export const initial: Draft = { mode: "local2", names: ["", "", "", ""] };
export function limit(value: string) {
  return value.slice(0, 18).replace(/[\uD800-\uDBFF]$/, "");
}
export function buildRoster({ mode, names }: Draft): readonly Seat[] {
  const count = { solo: 1, ai: 2, local2: 2, local3: 3, local4: 4 }[mode];
  return names.slice(0, count).map((name, i) => {
    const number = (i + 1) as SeatNumber;
    return mode === "ai" && number === 2
      ? { number, control: "computer", name: "Computer" }
      : {
          number,
          control: "human",
          name: limit(name.trim()) || "Player " + number,
        };
  });
}
