import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";

export function useMotion() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    const update = (reduced: boolean) => setEnabled(!reduced);
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      update,
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) update(value);
      })
      .catch(() => {});
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return enabled;
}
export function Transition({
  enabled,
  reverse,
  gap = 14,
  children,
}: {
  enabled: boolean;
  reverse?: boolean;
  gap?: number;
  children: ReactNode;
}) {
  const [progress] = useState(() => new Animated.Value(enabled ? 0 : 1));
  useEffect(() => {
    if (!enabled) {
      progress.setValue(1);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 270,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [enabled, progress]);
  return (
    <Animated.View
      style={{
        gap,
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [reverse ? -16 : 16, 0],
            }),
          },
          {
            scale: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.97, 1],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
