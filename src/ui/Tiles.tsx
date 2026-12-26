import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { range, type State } from "../games/base";
import { from, pack, progress, type TileGame } from "../games/axial";
import { gardens, resource } from "../games/islands";
import { marks, pieces } from "./Board";
import { ink } from "./theme";
import { Feedback, Surface, Marble } from "./Surface";
import palettes from "./palettes.json";
import type { Id } from "../games";

type Props = {
  game: TileGame;
  id: Id;
  state: State;
  selected: number;
  legal: number[];
  tap: (i: number) => void;
  zoom: boolean;
  motion: boolean;
};
export function Tiles({
  game,
  id,
  state: t,
  selected,
  legal,
  tap,
  zoom,
  motion,
}: Props) {
  const { map, pair } = game;
  const { cells, coords, r } = map;
  const positions = cells.map((i) => {
    const [x, y] = coords(i);
    return x + y / 2;
  });
  const span = Math.max(...positions) * 2 + 1;
  const fit = Math.floor(
    (Math.min(useWindowDimensions().width, 620) - 64) / span,
  );
  const u = zoom ? Math.max(52, fit) : fit;
  const w = span * u + 20,
    h = (2 * r * 0.866 + 1.2) * u + 20;
  const sources = new Set(legal.map(from));
  return (
    <ScrollView
      horizontal
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
    >
      <View
        style={{
          width: w,
          height: h,
          backgroundColor: palettes[id].rim,
          borderRadius: 19,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            width: w - 20,
            height: h - 20,
          }}
        >
          <Surface id={id} trio={t.n === 3} />
        </View>
        {cells.map((i, k) => {
          const [x, y] = coords(i);
          const player = t.b[i];
          const source = pair && sources.has(i);
          const dest =
            pair && selected >= 0 && legal.includes(pack(selected, i));
          const enabled = pair ? source || dest : legal.includes(i);
          const goal =
            id === "chinese"
              ? range(t.n).find((p) => progress(i, p + 1, t.n) > 4)
              : undefined;
          const gold =
            (id === "orbit" || id === "flock") && gardens.includes(i);
          const label = String.fromCharCode(65 + x + r) + (y + r + 1);
          const mark = player
            ? id === "flock"
              ? String(t.extra[i])
              : marks[player - 1]
            : dest
              ? "•"
              : id === "market"
                ? "WOG"[resource(i)]
                : gold
                  ? "✦"
                  : goal !== undefined
                    ? marks[goal]
                    : "";
          const d = u * 0.76;
          const glyph = (
            <Text
              allowFontScaling={false}
              style={{
                fontWeight: "900",
                color: goal !== undefined && !player && !dest ? "white" : ink,
                fontSize: u * (id === "flock" ? 0.32 : 0.42),
                lineHeight: d * 0.8,
              }}
            >
              {mark}
            </Text>
          );
          const face = player ? (
            <Marble color={pieces[player - 1]} ring={id === "orbit"} size={d}>
              {glyph}
            </Marble>
          ) : (
            <View
              style={{
                width: d,
                height: d,
                borderRadius: u,
                backgroundColor: dest ? "#B6FF68" : "transparent",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {glyph}
            </View>
          );
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={
                label +
                (player ? " player " + player : "") +
                (dest ? " destination" : "") +
                (gold ? " gold" : "") +
                (id === "market" || id === "flock" ? " " + mark : "")
              }
              disabled={!enabled}
              onPress={() => tap(i)}
              style={({ pressed }) => ({
                position: "absolute",
                top: h / 2 + (y * 0.866 - 0.43) * u,
                left: w / 2 + (positions[k] - 0.5) * u,
                width: u,
                height: 0.86 * u,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed && motion ? 0.88 : 1 }],
              })}
            >
              {(selected === i || i === t.last || source) && (
                <View
                  style={{
                    position: "absolute",
                    width: u * 0.91,
                    height: u * 0.91,
                    borderRadius: u,
                    borderColor:
                      selected === i
                        ? "#DA315D"
                        : i === t.last
                          ? "#CD7200"
                          : "#157456",
                    borderWidth: selected === i ? 3 : 1.5,
                  }}
                />
              )}
              {motion && (i === t.last || i === selected || dest) ? (
                <Feedback
                  motion={motion}
                  kind={selected === i ? "select" : "pop"}
                >
                  {face}
                </Feedback>
              ) : (
                face
              )}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
