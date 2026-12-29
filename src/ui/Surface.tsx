import { memo, useEffect, useRef, type ReactNode } from "react";
import { View, Animated, Easing, StyleSheet } from "react-native";
import { SvgXml } from "react-native-svg";
import sheets from "./surfaces.json";
import type { Id } from "../games";

export const Surface = memo(function Surface({
  id,
  duo = false,
  trio = false,
}: {
  id: Id;
  duo?: boolean;
  trio?: boolean;
}) {
  if (id === "memory" || id === "math" || id === "chess") return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <SvgXml
        width="100%"
        height="100%"
        xml={
          sheets[
            id === "ludo" && duo
              ? "duo"
              : id === "chinese" && trio
                ? "trio"
                : id
          ]
        }
      />
    </View>
  );
});

export function Feedback({
  children,
  motion,
  kind,
  distance = 0,
}: {
  children: ReactNode;
  motion: boolean;
  kind: "drop" | "flip" | "pop" | "select";
  distance?: number;
}) {
  const t = useRef(new Animated.Value(motion ? 0 : 1)).current;
  useEffect(() => {
    if (!motion) {
      t.setValue(1);
      return;
    }
    t.setValue(0);
    const animation = Animated.timing(t, {
      duration: kind === "drop" ? 370 : kind === "flip" ? 290 : 210,
      toValue: 1,
      useNativeDriver: true,
      easing: Easing.out(Easing.quad),
    });
    animation.start();
    return () => animation.stop();
  }, [motion, t, kind]);
  const scale = t.interpolate({
    inputRange: [0, 0.72, 1],
    outputRange: kind === "select" ? [1, 1.2, 1.12] : [0.72, 1.1, 1],
  });
  const transform =
    kind === "drop"
      ? [
          {
            translateY: t.interpolate({
              inputRange: [0, 0.7, 0.84, 1],
              outputRange: [-distance, 0, -9, 0],
            }),
          },
        ]
      : kind === "flip"
        ? [
            {
              scaleX: t.interpolate({
                inputRange: [0, 0.48, 1],
                outputRange: [1, 0.06, 1],
              }),
            },
          ]
        : [{ scale }];
  return <Animated.View style={{ transform }}>{children}</Animated.View>;
}

export function Marble({
  color,
  size,
  ring = false,
  children,
}: {
  color: string;
  size: number;
  ring?: boolean;
  children?: ReactNode;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: color,
        borderWidth: 1,
        borderTopColor: "#ffffffa0",
        borderColor: "#11122540",
        borderBottomWidth: size * 0.11,
        boxShadow: "0 2px 3px rgba(19,14,43,0.38)",
      }}
    >
      {ring && (
        <View
          style={{
            position: "absolute",
            width: "78%",
            height: "82%",
            borderRadius: size,
            borderWidth: 1.5,
            borderColor: "#190f372e",
            borderBottomColor: "#ffffff80",
          }}
        />
      )}
      <View
        style={{
          position: "absolute",
          left: "18%",
          top: "12%",
          width: "35%",
          height: "17%",
          backgroundColor: "#ffffff82",
          borderRadius: size,
          transform: [{ rotate: "-26deg" }],
        }}
      />
      {children}
    </View>
  );
}
