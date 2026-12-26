import { Animated, Text, View, Easing } from "react-native";
import { useEffect, useRef } from "react";
import { range, type State } from "../games/base";
import { spot } from "../games/table";
import { Marble } from "./Surface";

export function raceCell(ludo: boolean, n: number, j: number, d: number) {
  if (ludo) {
    const i = spot(j, d, n);
    return (i % 15) * 15 + 14 - Math.floor(i / 15);
  }
  const row = Math.floor((d - 1) / 10);
  return (9 - row) * 10 + (row % 2 ? 9 - ((d - 1) % 10) : (d - 1) % 10);
}
export function Pointers({
  t,
  u,
  ludo,
  motion,
  colors,
}: {
  t: State;
  u: number;
  ludo: boolean;
  motion: boolean;
  colors: string[];
}) {
  const cells = t.extra.map((d, j) => raceCell(ludo, t.n, j, d));
  return (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>
      {cells.map((cell, j) => {
        const group = range(cells.length).filter((i) => cells[i] === cell);
        const cols = Math.ceil(Math.sqrt(group.length)),
          index = group.indexOf(j);
        const p = ludo ? Math.floor(j / 4) : j;
        return (
          <Pin
            key={j}
            {...{ u, ludo, t, j, motion }}
            color={colors[p]}
            label={String((ludo ? j % 4 : j) + 1)}
            cols={cols}
            index={index}
            active={!t.winner && p + 1 === t.turn}
          />
        );
      })}
    </View>
  );
}
function Pin({
  u,
  ludo,
  t,
  j,
  motion,
  color,
  label,
  cols,
  index,
  active,
}: {
  u: number;
  ludo: boolean;
  t: State;
  j: number;
  motion: boolean;
  color: string;
  label: string;
  cols: number;
  index: number;
  active: boolean;
}) {
  const d = t.extra[j],
    w = ludo ? 15 : 10;
  const previous = useRef(d);
  const point = (v: number) => {
    const i = raceCell(ludo, t.n, j, v);
    return { x: i % w, y: Math.floor(i / w) };
  };
  const pos = useRef(new Animated.ValueXY(point(d))).current;
  const lift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = previous.current;
    previous.current = d;
    if (!motion || a === d || t.last < 0) {
      pos.setValue(point(d));
      lift.setValue(0);
      return;
    }
    const end = ludo ? d : a + t.roll;
    const steps = end >= a ? range(end - a).map((k) => a + k + 1) : [];
    if (end !== d || !steps.length) steps.push(d);
    const anim = Animated.sequence([
      Animated.delay(ludo ? 0 : 590),
      ...steps.map((v, i) => {
        const duration = !ludo && v === d && end !== d ? 440 : 135;
        return Animated.parallel([
          Animated.timing(pos, {
            toValue: point(v),
            duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(lift, {
              toValue: -0.31,
              duration: duration / 2,
              useNativeDriver: true,
            }),
            Animated.timing(lift, {
              toValue: 0,
              duration: duration / 2,
              useNativeDriver: true,
            }),
          ]),
        ]);
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
      lift.setValue(0);
      pos.setValue(point(d));
    };
  }, [t, motion]);
  const size = u / cols;
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: (index % cols) * size,
        top: Math.floor(index / cols) * size,
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        transform: [
          { translateX: Animated.multiply(pos.x, u) },
          { translateY: Animated.multiply(Animated.add(pos.y, lift), u) },
        ],
      }}
    >
      <View
        style={{
          position: "absolute",
          bottom: 0,
          width: size * 0.86,
          height: size * 0.42,
          borderRadius: size,
          backgroundColor: color,
          borderWidth: 1,
          borderColor: "#272444",
          boxShadow: "0 2px 2px #0005",
        }}
      />
      <View
        style={{
          width: size * 0.49,
          height: size * 0.49,
          backgroundColor: "#fff",
          transform: [{ rotate: "45deg" }],
          position: "absolute",
          bottom: size * 0.23,
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: size * 0.42,
          padding: 1.5,
          borderRadius: size,
          backgroundColor: active ? "#FFF968" : "white",
          boxShadow: "0 1px 3px #0009",
        }}
      >
        <Marble size={size * 0.72} color={color}>
          <Text
            allowFontScaling={false}
            style={{
              fontWeight: "900",
              color: "#16172B",
              fontSize: size * 0.42,
              lineHeight: size * 0.52,
            }}
          >
            {label}
          </Text>
        </Marble>
      </View>
    </Animated.View>
  );
}
