import { useEffect, useRef, useState } from "react";
import { View, Animated, Easing } from "react-native";
import { ink, paper } from "./theme";
import { range, type State } from "../games/base";
const pips = ["", "4", "08", "048", "0268", "02468", "023568"];
export function Die({
  value,
  turn,
  motion,
}: {
  value: number;
  turn: State;
  motion: boolean;
}) {
  const [face, setFace] = useState(value);
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!motion) {
      setFace(value);
      progress.setValue(1);
      return;
    }
    const timers = [0, 62, 129, 200, 286, 390, 510].map((ms, i) =>
      setTimeout(
        () => setFace(i === 6 ? value : ((value + i * 5) % 6) + 1),
        ms,
      ),
    );
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 590,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
      timers.forEach(clearTimeout);
    };
  }, [turn, motion, value]);
  return (
    <Animated.View
      style={{
        width: 46,
        height: 46,
        borderRadius: 10,
        backgroundColor: paper,
        padding: 5,
        boxShadow: "0 4px 0 #B7ACC0, 0 6px 8px #12092040",
        flexDirection: "row",
        flexWrap: "wrap",
        transform: [
          { perspective: 360 },
          {
            translateY: progress.interpolate({
              inputRange: [0, 0.36, 0.65, 0.84, 1],
              outputRange: [0, -23, 0, -6, 0],
            }),
          },
          {
            rotateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["-540deg", "0deg"],
            }),
          },
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["-390deg", "0deg"],
            }),
          },
          {
            scale: progress.interpolate({
              inputRange: [0, 0.65, 1],
              outputRange: [0.5, 1.14, 1],
            }),
          },
        ],
      }}
    >
      {range(9).map((i) => (
        <View
          key={i}
          style={{
            width: 8,
            height: 8,
            margin: 2,
            borderRadius: 4,
            backgroundColor: pips[face].includes(String(i)) ? ink : paper,
          }}
        />
      ))}
    </Animated.View>
  );
}
