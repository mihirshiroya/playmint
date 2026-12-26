import { useEffect, useRef } from "react";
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
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!motion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [turn, motion]);
  return (
    <Animated.View
      style={{
        width: 46,
        height: 46,
        borderRadius: 10,
        backgroundColor: paper,
        padding: 5,
        flexDirection: "row",
        flexWrap: "wrap",
        transform: [
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange: ["-150deg", "0deg"],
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
            backgroundColor: pips[value].includes(String(i)) ? ink : paper,
          }}
        />
      ))}
    </Animated.View>
  );
}
