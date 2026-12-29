import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { range, type State } from "../games/base";
import {
  square,
  side,
  kind,
  fromSquare,
  toSquare,
  pieceNames,
  promotion,
  promotions,
} from "../games/chess";
import { ChessPiece } from "./ChessPieces";
import { ink } from "./theme";

const names = ["White", "Black"];
const palette = {
  rim: "#153F38",
  light: "#F7EACD",
  dark: "#58967F",
  last: ["#F9DC84", "#C4B756"],
};
function Slide({
  code,
  dx,
  dy,
  size,
  motion,
}: {
  code: number;
  dx: number;
  dy: number;
  size: number;
  motion: boolean;
}) {
  const amount = useRef(new Animated.Value(motion ? 1 : 0)).current;
  useEffect(() => {
    if (!motion) {
      amount.setValue(0);
      return;
    }
    const anim = Animated.timing(amount, {
      toValue: 0,
      duration: 215,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [amount, motion]);
  return (
    <Animated.View
      style={{
        transform: [
          { translateX: Animated.multiply(amount, dx) },
          { translateY: Animated.multiply(amount, dy) },
        ],
      }}
    >
      <ChessPiece code={code} size={size} />
    </Animated.View>
  );
}
type Props = {
  state: State;
  legal: number[];
  flipped: boolean;
  motion: boolean;
  act: (a: number) => void;
  onSelect: () => void;
};
export function ChessBoard({
  state: t,
  legal,
  flipped,
  motion,
  act,
  onSelect,
}: Props) {
  const [selected, select] = useState(-1);
  const [choices, setPromote] = useState<number[]>([]);
  const promote = legal.length ? choices : [];
  const { width } = useWindowDimensions();
  const u = Math.min(width - 56, 560) / 8;
  const { checked, notation } = t.chess!;
  const index = (v: number) => (flipped ? 63 - v : v);
  const origin = t.last < 0 ? -1 : fromSquare(t.last),
    end = t.last < 0 ? -1 : toSquare(t.last);
  const castle =
    end >= 0 && kind(t.b[end]) === 5 && Math.abs(end - origin) === 2;
  const rook = castle ? (end > origin ? end - 1 : end + 1) : -1;
  const rookFrom = end > origin ? end + 1 : end - 2;
  const moves = legal.filter((a) => fromSquare(a) === selected);
  function commit(a: number) {
    setPromote([]);
    select(-1);
    act(a);
  }
  function tap(i: number) {
    const targets = moves.filter((a) => toSquare(a) === i);
    if (targets.length > 1) setPromote(targets);
    else if (targets.length) commit(targets[0]);
    else {
      select(i !== selected && legal.some((a) => fromSquare(a) === i) ? i : -1);
      onSelect();
    }
  }
  return (
    <View style={styles.frame}>
      <View
        style={{
          height: 8 * u,
          width: 8 * u,
          overflow: "hidden",
          borderRadius: 8,
        }}
      >
        <View
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden={!!promote.length}
          importantForAccessibility={
            promote.length ? "no-hide-descendants" : "auto"
          }
        >
          {range(64).map((v) => {
            const i = index(v),
              x = v % 8,
              y = Math.floor(v / 8),
              dark = (x + y) % 2,
              code = t.b[i];
            const hint = moves.some((a) => toSquare(a) === i);
            const capture =
              hint &&
              (!!code || (kind(t.b[selected]) === 0 && i % 8 !== selected % 8));
            const label =
              square(i) +
              (code
                ? " " + names[side(code) - 1] + " " + pieceNames[kind(code)]
                : "");
            const color = dark ? palette.light : palette.rim;
            return (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={
                  hint ? (capture ? "Capture here" : "Move here") : undefined
                }
                accessibilityState={{
                  selected: selected === i,
                  disabled: legal.length === 0,
                }}
                disabled={!legal.length || !!promote.length}
                onPress={() => tap(i)}
                style={{
                  position: "absolute",
                  left: x * u,
                  top: y * u,
                  width: u,
                  height: u,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor:
                    i === checked
                      ? "#FF745F"
                      : selected === i
                        ? "#B9FF58"
                        : i === origin || i === end
                          ? palette.last[dark]
                          : dark
                            ? palette.dark
                            : palette.light,
                }}
              >
                {x === 0 && (
                  <Text style={[styles.coord, { top: 0, left: 2, color }]}>
                    {square(i)[1]}
                  </Text>
                )}
                {y === 7 && (
                  <Text style={[styles.coord, { bottom: 0, right: 2, color }]}>
                    {square(i)[0]}
                  </Text>
                )}
                {hint &&
                  (capture ? (
                    <View
                      style={{
                        width: u - 3,
                        height: u - 3,
                        borderRadius: u,
                        borderColor: "#AF3728",
                        borderWidth: 3,
                      }}
                    />
                  ) : (
                    <View
                      style={{
                        width: u * 0.29,
                        height: u * 0.29,
                        borderRadius: u,
                        backgroundColor: "#133B3590",
                      }}
                    />
                  ))}
              </Pressable>
            );
          })}
        </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {t.b.map((code, i) => {
            if (!code) return null;
            const v = index(i),
              from = i === end ? origin : i === rook ? rookFrom : -1;
            const size = u * 0.93;
            return (
              <View
                key={i}
                style={{
                  position: "absolute",
                  top: Math.floor(v / 8) * u + (u - size) / 2,
                  left: (v % 8) * u + (u - size) / 2,
                  zIndex: from >= 0 ? 2 : 1,
                }}
              >
                {from < 0 ? (
                  <ChessPiece code={code} size={size} />
                ) : (
                  <Slide
                    key={notation.length}
                    code={code}
                    size={size}
                    motion={motion}
                    dx={((index(from) % 8) - (v % 8)) * u}
                    dy={(Math.floor(index(from) / 8) - Math.floor(v / 8)) * u}
                  />
                )}
              </View>
            );
          })}
        </View>
        {!!promote.length && (
          <View
            accessibilityViewIsModal
            style={[StyleSheet.absoluteFill, styles.overlay]}
          >
            <Text style={{ color: "white", fontSize: 19, fontWeight: "900" }}>
              Promote pawn
            </Text>
            <View style={{ flexDirection: "row", gap: 5 }}>
              {promotions.map((p, j) => {
                const code = 5 - j + (t.turn - 1) * 6;
                const name = pieceNames[kind(code)];
                return (
                  <Pressable
                    key={p}
                    accessibilityRole="button"
                    accessibilityLabel={"Promote to " + name}
                    onPress={() =>
                      commit(promote.find((a) => promotion(a) === p)!)
                    }
                    style={{
                      width: u * 1.72,
                      borderRadius: 12,
                      backgroundColor: palette.light,
                      alignItems: "center",
                      paddingBottom: 6,
                    }}
                  >
                    <ChessPiece code={code} size={u * 1.38} />
                    <Text
                      style={{ fontSize: 11, fontWeight: "800", color: ink }}
                    >
                      {name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              style={{ padding: 12 }}
              onPress={() => setPromote([])}
            >
              <Text style={{ color: "white", fontWeight: "700" }}>Cancel</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}
export function ChessHistory({ moves }: { moves: string[] }) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  if (!moves.length) return null;
  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() =>
        scroll.current?.scrollToEnd({ animated: false })
      }
      contentContainerStyle={{ gap: 6 }}
    >
      {moves.map((m, i) => (
        <View
          key={i}
          style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
        >
          {i % 2 === 0 && (
            <Text style={{ color: ink, fontWeight: "800", marginLeft: 6 }}>
              {i / 2 + 1}.
            </Text>
          )}
          <Text
            style={{
              color: i === moves.length - 1 ? "white" : ink,
              fontWeight: "700",
              backgroundColor: i === moves.length - 1 ? palette.rim : "#fff9",
              borderRadius: 7,
              padding: 7,
            }}
          >
            {m}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}
export function Taken({
  captured,
  seat,
}: {
  captured: number[];
  seat: number;
}) {
  const pieces = captured
    .filter((c) => side(c) !== seat)
    .sort((a, b) => kind(b) - kind(a));
  if (!pieces.length) return null;
  return (
    <View
      accessible
      accessibilityLabel={
        "Captured " + pieces.map((c) => pieceNames[kind(c)]).join(", ")
      }
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        backgroundColor: "#C2DDD2",
        alignSelf: "flex-start",
        borderRadius: 8,
        paddingRight: 7,
      }}
    >
      {pieces.map((code, i) => (
        <View key={i} style={{ marginRight: -5 }}>
          <ChessPiece code={code} size={17} />
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  frame: {
    alignSelf: "center",
    padding: 6,
    backgroundColor: palette.rim,
    borderRadius: 15,
    boxShadow: "0 5px 0 #0D2522,0 10px 15px #0A292934",
  },
  coord: { position: "absolute", fontWeight: "900", fontSize: 9 },
  overlay: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#091929DF",
    gap: 10,
  },
});
