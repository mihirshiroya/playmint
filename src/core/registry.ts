import { modes, type Mode, type Seat, type SeatNumber } from "./roster.ts";
export type Listing = { id: string; title: string; modes: readonly Mode[] };
export type GameResult =
  | { kind: "success"; seat: SeatNumber }
  | { kind: "ranking"; order: readonly SeatNumber[] }
  | { kind: "draw" };
export type LegalAction<A> = { id: string; action: A };
export interface GameRules<S, A> {
  init(seats: readonly Seat[], seed: number): S;
  activeSeat(state: S): SeatNumber | null;
  legalActions(state: S): readonly LegalAction<A>[];
  apply(state: S, action: A): S;
  result(state: S): GameResult | null;
}
export function registry(items: readonly Listing[]) {
  const seen = new Set<string>();
  return Object.freeze(
    items.map((item) => {
      const id = item.id.trim();
      if (!id || seen.has(id)) throw Error("Blank or duplicate game ID");
      seen.add(id);
      const list = item.modes;
      if (
        !list.length ||
        new Set(list).size !== list.length ||
        list.some((m) => !modes.includes(m))
      )
        throw Error("Invalid modes");
      return Object.freeze({ ...item, id, modes: Object.freeze([...list]) });
    }),
  );
}
import { games } from "../games/index.ts";
import { arcade } from "../arcade/catalog.ts";
export const catalog = registry([
  ...Object.entries(arcade).map(([id, g]) => ({
    id,
    title: g.title,
    modes: modes.filter((m) => m === "solo" || m === "ai" || m === "local2"),
  })),
  ...Object.entries(games).map(([id, g]) => ({
    id,
    title: g.title,
    modes: modes.filter(
      (m) =>
        (g.multi || !(m === "local3" || m === "local4")) &&
        !(id === "sea" && m === "solo"),
    ),
  })),
]);
