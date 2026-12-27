import { Pointers, raceCell } from "./Pointers";
import {
  Animated,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { range, type State } from "../games/base";
import { games, type Id } from "../games";
import { block, winningLine } from "../games/lines";
import { owner } from "../games/strategy";
import { portals } from "../games/table";
import { Feedback, Marble, Surface } from "./Surface";
import palettes from "./palettes.json";
import { useEffect, useRef } from "react";
export const pieces = ["#FF7155", "#529CFF", "#FFC837", "#48D791"];
export const marks = ["×", "○", "△", "◇"];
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
const ink = "#161934";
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
  const line = winningLine(games[id], t);
  const { rim, bed } = palettes[id];
  const available = Math.min(useWindowDimensions().width - 58, 560);
  const u = zoom ? Math.max(48, available / w) : available / w;
  const seaIndex = defense ? 2 - t.turn : t.turn - 1;
  const previous = useRef(t);
  useEffect(() => {
    previous.current = t;
  }, [t]);
  const old = previous.current;
  const mono = ["go", "gomoku", "reversi"].includes(id);
  function cell(i: number) {
    const x = i % w,
      y = Math.floor(i / w),
      v = t.b[i],
      odd = (x + y) % 2;
    let player = v,
      action = i,
      enabled = legal.includes(i),
      label = "",
      bg = "transparent",
      color = ink,
      font = 0.56;
    let content: React.ReactNode = null;
    const recent = i === t.last;
    const source =
      id === "checkers" && legal.some((m) => Math.floor(m / 64) === i);
    const dest =
      id === "checkers" && selected >= 0 && legal.includes(selected * 64 + i);
    if (id === "checkers") {
      player = owner(v);
      enabled = source || dest;
      if (dest) {
        bg = "#BAFF85";
        label = "•";
      }
      if (v > 2) label = "♛";
    }
    if (id === "four") {
      action = legal.find((j) => j % 7 === x) ?? -1;
      enabled = action !== -1;
    }
    if (id === "reversi" && enabled) {
      label = "•";
      color = "#B5FFD6";
    }
    if (id === "tic" || id === "ultimate") {
      player = 0;
      label = marks[v - 1] || "";
      color = v === 1 ? "#FF573C" : "#206BEE";
      font = 0.8;
      if (id === "ultimate") {
        const k = block(i),
          result = t.extra[k];
        if (result)
          bg = result === -1 ? "#22224448" : pieces[result - 1] + "90";
        else if (k === t.target) bg = "#FFF34177";
      }
    }
    if (id === "dots") {
      player = 0;
      if (odd) {
        const lineColor = pieces[v - 1] || "#D7DCF3";
        content = (
          <View
            style={{
              height: u * (x % 2 ? 0.16 : 1.64),
              width: u * (x % 2 ? 1.64 : 0.16),
              borderRadius: u,
              backgroundColor: lineColor,
            }}
          />
        );
      } else if (x % 2) {
        if (v)
          content = (
            <View
              style={{
                width: u * 1.5,
                height: u * 1.5,
                borderRadius: u * 0.3,
                backgroundColor: pieces[v - 1] + "66",
                borderStyle: "dashed",
                borderWidth: 2,
                borderColor: pieces[v - 1],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{ color: ink, fontWeight: "900", fontSize: u * 0.55 }}
              >
                {marks[v - 1]}
              </Text>
            </View>
          );
      } else label = "●";
    }
    if (id === "sea") {
      player = 0;
      const shot = t.shots[seaIndex][i],
        ship = defense && t.fleets[t.turn - 1][i];
      enabled = !defense && enabled;
      if (ship || shot) {
        label = shot === 2 ? "×" : shot ? "•" : "◆";
        content = (
          <View
            style={{
              width: u * 0.78,
              height: u * 0.78,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: shot ? u : u * 0.17,
              backgroundColor:
                shot === 2 ? "#FF563D" : shot ? "#175079" : "#8CE9FF",
              borderBottomWidth: 2,
              borderColor: "#032443",
            }}
          >
            <Text
              allowFontScaling={false}
              style={{
                color: shot ? "white" : bed,
                fontWeight: "900",
                fontSize: u * 0.5,
              }}
            >
              {label}
            </Text>
          </View>
        );
      }
    }
    if (id === "snakes" || id === "ludo") {
      player = 0;
      enabled = false;
      const n = (9 - y) * 10 + (y % 2 ? x + 1 : 10 - x);
      const tokens = range(t.extra.length).filter((j) =>
        id === "snakes"
          ? t.extra[j] === n
          : raceCell(true, t.n, j, t.extra[j]) === i,
      );
      label =
        id === "snakes"
          ? String(n) + (portals[n] ? " to " + portals[n] : "")
          : "";
      if (id === "ludo") {
        const playable = tokens.filter((j) => legal.includes(j));
        if (playable.length === 1) {
          enabled = true;
          action = playable[0];
          label = "move token " + ((action % 4) + 1);
        }
        if (playable.length) bg = "#B3FF6A";
      }
      content = (
        <View style={{ width: u, height: u }}>
          {id === "snakes" && (
            <Text
              allowFontScaling={false}
              style={{
                position: "absolute",
                top: 0,
                left: 1,
                color: ink,
                fontWeight: "900",
                fontSize: u * 0.27,
                textShadowColor: "white",
                textShadowRadius: 2,
              }}
            >
              {n}
            </Text>
          )}
        </View>
      );
    }
    if (player) {
      const paint = mono
        ? player === 1
          ? "#242334"
          : "#FFFCF2"
        : id === "four" && player === 2
          ? "#FFCF2F"
          : pieces[player - 1];
      content = (
        <Marble
          ring={id === "checkers" || id === "four"}
          color={paint}
          size={u * (id === "four" ? 0.76 : 0.82)}
        >
          {id === "checkers" && (
            <Text
              allowFontScaling={false}
              style={{
                fontSize: u * (v > 2 ? 0.44 : 0.29),
                color: v > 2 ? ink : "#FFFFFFAA",
              }}
            >
              {v > 2 ? "♛" : "★"}
            </Text>
          )}
        </Marble>
      );
    }
    if (!content && label)
      content = (
        <Text
          allowFontScaling={false}
          style={{
            fontWeight: "900",
            fontSize: u * font,
            lineHeight: u * 0.97,
            color,
            textShadowRadius: 1,
            textShadowColor: "#24214244",
            textShadowOffset: { width: 0, height: 2 },
          }}
        >
          {label}
        </Text>
      );
    const highlight =
      id !== "sea" &&
      id !== "snakes" &&
      id !== "ludo" &&
      (source || recent || selected === i);
    const kind =
      selected === i
        ? "select"
        : id === "four"
          ? "drop"
          : id === "reversi" && !recent
            ? "flip"
            : "pop";
    const changed =
      id === "sea"
        ? old.shots[seaIndex]?.[i] !== t.shots[seaIndex][i]
        : v !== old.b[i];
    return (
      <Pressable
        key={i}
        accessibilityRole="button"
        accessibilityLabel={
          String.fromCharCode(65 + x) +
          (y + 1) +
          (player ? " player " + player : "") +
          (label ? " " + label : "")
        }
        onPress={() => tap(action)}
        disabled={!enabled}
        style={({ pressed }) => ({
          width: u,
          height: u,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: pressed ? "#FFDA6EAA" : bg,
          transform: [{ scale: pressed && motion ? 0.91 : 1 }],
          zIndex: pressed || selected === i ? 2 : 0,
        })}
      >
        {highlight && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: u * 0.96,
              height: u * 0.96,
              borderRadius: id === "ultimate" || id === "tic" ? u * 0.14 : u,
              borderWidth: selected === i ? 3 : 1.5,
              borderColor:
                selected === i ? "#FFEA48" : recent ? "#EF9C13" : "#B1FF9E",
            }}
          />
        )}
        {content &&
        (changed || selected === i) &&
        id !== "ludo" &&
        id !== "snakes" ? (
          <Feedback motion={motion} kind={kind} distance={u * y}>
            {content}
          </Feedback>
        ) : (
          content
        )}
      </Pressable>
    );
  }
  return (
    <ScrollView
      horizontal
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingBottom: 8,
      }}
    >
      <View
        style={{
          backgroundColor: rim,
          padding: 7,
          borderRadius: 20,
          borderBottomWidth: 5,
          borderColor: ink,
        }}
      >
        <View
          style={{
            width: w * u,
            height: h * u,
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <Surface id={id} duo={t.n === 2} />
          {range(h).map((y) => (
            <View key={y} style={{ flexDirection: "row" }}>
              {range(w).map((x) => cell(y * w + x))}
            </View>
          ))}
          {line && <Strike ends={line} u={u} w={w} motion={motion} />}
          {(id === "snakes" || id === "ludo") && (
            <Pointers
              t={t}
              u={u}
              ludo={id === "ludo"}
              motion={motion}
              colors={pieces}
            />
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function Strike({
  ends: [a, b],
  u,
  w,
  motion,
}: {
  ends: number[];
  u: number;
  w: number;
  motion: boolean;
}) {
  const progress = useRef(new Animated.Value(motion ? 0 : 1)).current;
  useEffect(() => {
    if (!motion) {
      progress.setValue(1);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 360,
      delay: 230,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [motion, progress]);
  const dx = (b % w) - (a % w),
    dy = Math.floor(b / w) - Math.floor(a / w);
  const length = (Math.hypot(dx, dy) + 0.56) * u,
    height = Math.min(10, Math.max(4, u * 0.15));
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: ((a % w) + 0.5 + dx / 2) * u - length / 2,
        top: (Math.floor(a / w) + 0.5 + dy / 2) * u - height / 2,
        width: length,
        height,
        transform: [{ rotate: Math.atan2(dy, dx) + "rad" }],
      }}
    >
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: "#FFED63",
          borderWidth: 1,
          borderColor: "#352141",
          borderRadius: 10,
          boxShadow: "0 0 5px #FFE66A",
          transform: [{ scaleX: progress }],
        }}
      />
    </View>
  );
}
