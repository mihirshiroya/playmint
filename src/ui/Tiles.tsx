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
import { ink, paper } from "./theme";
import { Transition } from "./Transition";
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
        style={{ width: w, height: h, backgroundColor: ink, borderRadius: 20 }}
      >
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
          let fill = gold
            ? "#FFCE58"
            : goal !== undefined
              ? pieces[goal]
              : paper;
          if (id === "market")
            fill = ["#A3D7AF", "#D5C9F1", "#F9D689"][resource(i)];
          if (id === "havannah" && map.near[i].length === 3) fill = "#FFDB85";
          if (id === "hex")
            fill =
              Math.abs(y) === r
                ? "#FFBD9F"
                : Math.abs(x) === r
                  ? "#99E1DC"
                  : paper;
          if (dest) fill = "#C3F77A";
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
          const face = (
            <View
              style={{
                width: d,
                height: d,
                borderRadius: d / 2,
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: player ? pieces[player - 1] : "transparent",
                borderWidth: player ? 1.5 : 0,
                borderColor: ink,
                borderBottomWidth: player ? 3 : 0,
              }}
            >
              <Text
                allowFontScaling={false}
                style={{
                  fontWeight: "900",
                  color: ink,
                  fontSize: u * (id === "flock" ? 0.33 : 0.5),
                  lineHeight: d * 0.83,
                }}
              >
                {mark}
              </Text>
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
              })}
            >
              {[0, 60, 120].map((angle) => (
                <View
                  key={angle}
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    width: u - 2,
                    height: (u - 2) / Math.sqrt(3),
                    backgroundColor: fill,
                    transform: [{ rotate: angle + "deg" }],
                  }}
                />
              ))}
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
              {motion && i === t.last ? (
                <Transition enabled>{face}</Transition>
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
