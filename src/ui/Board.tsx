import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { range, type State } from "../games/base";
import { games, type Id } from "../games";
import { block } from "../games/lines";
import { owner } from "../games/strategy";
import { portals, safe, spot, track } from "../games/table";
import { colors, ink, paper } from "./theme";
import { Transition } from "./Transition";

type Props = {
  id: Id;
  state: State;
  legal: number[];
  selected: number;
  tap: (i: number) => void;
  zoom: boolean;
  motion: boolean;
  defense?: boolean;
};
export const pieces = ["#FF926D", "#57D7D1", "#FFD450", "#BCABFF"];
export const marks = ["×", "○", "△", "◇"];
export function Board({
  id,
  state: t,
  legal,
  selected,
  tap,
  zoom,
  motion,
  defense,
}: Props) {
  const { w, h } = games[id];
  const size = Math.floor(Math.min(useWindowDimensions().width - 56, 564) / w);
  const u = zoom ? Math.max(44, size) : size;
  const seaIndex = defense ? 2 - t.turn : t.turn - 1;
  function cell(i: number) {
    const x = i % w,
      y = Math.floor(i / w),
      odd = (x + y) % 2;
    let v = t.b[i],
      bg = odd ? "#F6EFDB" : "#FFF9EB",
      text = "",
      piece = 0,
      action = i,
      enabled = legal.includes(i),
      fg = ink,
      scale = 0.6;
    let recent = i === t.last,
      grid = false;
    switch (id) {
      case "tic":
      case "ultimate":
        text = v ? marks[v - 1] : "";
        fg = v === 1 ? "#B43618" : "#006459";
        if (id === "ultimate") {
          const k = block(i),
            result = t.extra[k];
          bg = result
            ? colors[result - 1] || "#CDCBC0"
            : t.target === k
              ? "#FFEDAA"
              : paper;
        }
        break;
      case "four":
        bg = "#254A72";
        piece = v || -1;
        action = legal.find((j) => j % 7 === x) ?? -1;
        enabled = action !== -1;
        break;
      case "go":
      case "gomoku":
        bg = "#EEC182";
        grid = true;
        piece = v;
        if (
          !v &&
          [3, Math.floor(w / 2), w - 4].includes(x) &&
          [3, Math.floor(w / 2), w - 4].includes(y)
        )
          text = "•";
        break;
      case "reversi":
        bg = odd ? "#21836D" : "#187961";
        piece = v;
        if (enabled) {
          text = "•";
          fg = paper;
        }
        break;
      case "checkers": {
        const source = legal.some((m) => Math.floor(m / 64) === i);
        const dest = selected >= 0 && legal.includes(selected * 64 + i);
        bg =
          selected === i
            ? "#FFDB68"
            : dest
              ? "#AAE7BD"
              : source
                ? "#729B87"
                : odd
                  ? "#385550"
                  : "#F7E5C2";
        piece = owner(v);
        text = v > 2 ? "♛" : dest ? "•" : "";
        enabled = source || dest;
        break;
      }
      case "dots":
        bg = paper;
        if (!odd) {
          if (x % 2) {
            bg = v ? pieces[v - 1] : "#F3E9D2";
            text = v ? marks[v - 1] : "";
          } else text = "•";
        }
        break;
      case "sea": {
        const shot = t.shots[seaIndex][i];
        bg =
          shot === 2
            ? "#FF9168"
            : shot
              ? "#C6DAD9"
              : defense && t.fleets[t.turn - 1][i]
                ? "#85DED2"
                : odd
                  ? "#214B64"
                  : "#25536C";
        text =
          shot === 2
            ? "×"
            : shot
              ? "•"
              : defense && t.fleets[t.turn - 1][i]
                ? "◆"
                : "";
        enabled = !defense && enabled;
        recent = false;
        break;
      }
      case "snakes": {
        const n = (9 - y) * 10 + (y % 2 ? x + 1 : 10 - x),
          to = portals[n];
        bg = to ? (to > n ? "#AAE5BA" : "#FFB49D") : bg;
        text = String(n) + (to ? "\n" + (to > n ? "↑" : "↓") + to : "");
        scale = to ? 0.33 : 0.4;
        recent = false;
        enabled = false;
        break;
      }
      case "ludo": {
        bg = track.includes(i) ? paper : "#E6E2D1";
        for (let p = 0; p < 4; p++) {
          const home =
            (t.n === 2
              ? [pieces[0], "#D5D8D0", pieces[1], "#D5D8D0"]
              : pieces.slice(0, t.n))[p] || "#D5D8D0";
          if ((p < 2 ? x < 6 : x > 8) && (p === 1 || p === 2 ? y < 6 : y > 8))
            bg = home;
          if (
            range(6).some((d) => spot(p * 4, 51 + d, 4) === i) ||
            spot(p * 4, 0, 4) === i
          )
            bg = home;
        }
        if (safe.includes(i)) text = "★";
        if (i === 112) text = "◆";
        recent = t.last >= 0 && spot(t.last, t.extra[t.last], t.n) === i;
        enabled = false;
        break;
      }
    }
    const bw = id === "ultimate" ? 2 : 0;
    const disc =
      piece < 0
        ? "#142B44"
        : id === "go" || id === "reversi" || id === "gomoku"
          ? piece === 1
            ? ink
            : "white"
          : pieces[piece - 1];
    const content = piece ? (
      <View
        style={{
          backgroundColor: disc,
          width: u * 0.8,
          height: u * 0.8,
          borderRadius: u,
          alignItems: "center",
          justifyContent: "center",
          borderColor: "#00000035",
          borderBottomWidth: u * 0.08,
        }}
      >
        <Text
          allowFontScaling={false}
          style={{ fontSize: u * 0.48, color: ink }}
        >
          {text}
        </Text>
      </View>
    ) : id === "dots" && odd ? (
      <View
        style={{
          width: x % 2 ? u * 1.4 : u * 0.2,
          height: x % 2 ? u * 0.2 : u * 1.4,
          borderRadius: 6,
          backgroundColor: v ? pieces[v - 1] : "#CDC8B8",
        }}
      />
    ) : (
      <Text
        allowFontScaling={false}
        style={{
          fontSize: u * scale,
          textAlign: "center",
          fontWeight: "900",
          color: fg,
        }}
      >
        {text}
      </Text>
    );
    const tokens =
      id === "ludo"
        ? range(t.extra.length).filter((j) => spot(j, t.extra[j], t.n) === i)
        : id === "snakes"
          ? range(t.n).filter(
              (j) => t.extra[j] === (9 - y) * 10 + (y % 2 ? x + 1 : 10 - x),
            )
          : [];
    return (
      <Pressable
        key={i}
        accessibilityRole="button"
        accessibilityLabel={
          String.fromCharCode(65 + x) +
          (y + 1) +
          (piece > 0 ? " player " + piece : "") +
          (text ? " " + text : "")
        }
        disabled={!enabled}
        onPress={() => tap(action)}
        style={({ pressed }) => ({
          width: u,
          height: u,
          backgroundColor: pressed ? "#FBE987" : bg,
          alignItems: "center",
          justifyContent: "center",
          borderColor: recent ? "#E49918" : ink,
          borderWidth: recent ? 2 : grid || id === "dots" ? 0 : 0.4,
          ...(bw && !recent
            ? {
                borderLeftWidth: x % 3 === 0 ? bw : 0.4,
                borderTopWidth: y % 3 === 0 ? bw : 0.4,
              }
            : {}),
        })}
      >
        {grid && (
          <>
            <View
              style={{
                position: "absolute",
                height: 1,
                left: x ? 0 : u / 2,
                right: x === w - 1 ? u / 2 : 0,
                backgroundColor: "#825B32",
              }}
            />
            <View
              style={{
                position: "absolute",
                width: 1,
                top: y ? 0 : u / 2,
                bottom: y === h - 1 ? u / 2 : 0,
                backgroundColor: "#825B32",
              }}
            />
          </>
        )}
        {recent && motion ? (
          <Transition key={i} enabled>
            {content}
          </Transition>
        ) : (
          content
        )}
        {!!tokens.length && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: u,
              height: u,
              flexDirection: "row",
              flexWrap: "wrap",
              alignContent: "center",
              justifyContent: "center",
            }}
          >
            {tokens.map((j) => {
              const d =
                tokens.length > 9
                  ? u * 0.24
                  : tokens.length > 4
                    ? u * 0.32
                    : tokens.length > 1
                      ? u * 0.48
                      : u * 0.94;
              return (
                <Text
                  key={j}
                  allowFontScaling={false}
                  style={{
                    width: d,
                    height: d,
                    borderRadius: d / 2,
                    textAlign: "center",
                    color: ink,
                    lineHeight: d * 0.9,
                    fontWeight: "900",
                    fontSize: d * 0.66,
                    borderWidth: 1,
                    backgroundColor:
                      pieces[id === "ludo" ? Math.floor(j / 4) : j],
                  }}
                >
                  {id === "ludo" ? (j % 4) + 1 : marks[j]}
                </Text>
              );
            })}
          </View>
        )}
      </Pressable>
    );
  }
  return (
    <ScrollView
      horizontal
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
    >
      <View style={{ backgroundColor: ink, padding: 5, borderRadius: 10 }}>
        {range(h).map((y) => (
          <View key={y} style={{ flexDirection: "row" }}>
            {range(w).map((x) => cell(y * w + x))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
