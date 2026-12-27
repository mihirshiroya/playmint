import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { faces, problem } from "../games/brain";
import { range, type State } from "../games/base";
import { Transition } from "./Transition";
import { pieces } from "./Board";
import { Feedback } from "./Surface";
const keys: [string, string][] = [
  ["#B8FFED", "#57DBC0"],
  ["#FFEB99", "#FFBD52"],
  ["#E3CCFF", "#B79BFF"],
  ["#FFC6B6", "#FF8D86"],
];

function Card({
  label,
  owner,
  motion,
}: {
  label: string;
  owner: number;
  motion: boolean;
}) {
  const shown = label !== "?";
  const turn = useRef(new Animated.Value(shown ? 1 : 0)).current;
  // Keep the last public face visible as a missed pair turns back over.
  const face = useRef(shown ? label : "");
  useEffect(() => {
    if (shown) face.current = label;
    const toValue = shown ? 1 : 0;
    if (!motion) {
      turn.setValue(toValue);
      return;
    }
    const anim = Animated.timing(turn, {
      toValue,
      duration: 310,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [shown, label, motion, turn]);
  const side = (front: boolean) => ({
    ...StyleSheet.absoluteFill,
    backfaceVisibility: "hidden" as const,
    opacity: turn.interpolate({
      inputRange: [0.49, 0.51],
      outputRange: front ? [0, 1] : [1, 0],
      extrapolate: "clamp",
    }),
    transform: [
      { perspective: 550 },
      {
        rotateY: turn.interpolate({
          inputRange: [0, 1],
          outputRange: front ? ["-180deg", "0deg"] : ["0deg", "180deg"],
        }),
      },
    ],
  });
  return (
    <View style={{ aspectRatio: 0.93 }}>
      <Animated.View style={side(false)}>
        <LinearGradient
          colors={["#A98DFF", "#6843D9", "#4524B6"]}
          style={styles.tile}
        >
          <View
            style={{
              ...StyleSheet.absoluteFill,
              margin: 4,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: "#FFFFFF65",
            }}
          />
          <Text style={styles.star}>✦</Text>
          <View
            style={{
              width: "50%",
              aspectRatio: 1,
              transform: [{ rotate: "45deg" }],
              borderRadius: 9,
              backgroundColor: "#37208A80",
              borderWidth: 1,
              borderColor: "#F2D8FF95",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                transform: [{ rotate: "-45deg" }],
                fontSize: 21,
                fontWeight: "900",
                color: "white",
              }}
            >
              ?
            </Text>
          </View>
          <Text
            style={[
              styles.star,
              { bottom: 4, right: 6, top: undefined, left: undefined },
            ]}
          >
            ✦
          </Text>
        </LinearGradient>
      </Animated.View>
      <Animated.View
        accessibilityElementsHidden={!shown}
        importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
        style={side(true)}
      >
        <LinearGradient
          colors={["#FFFFFF", owner ? pieces[owner - 1] + "45" : "#FFF2B5"]}
          style={[
            styles.tile,
            { borderColor: owner ? pieces[owner - 1] : "#FFD85D" },
          ]}
        >
          <Text style={{ fontSize: 28 }}>{shown ? label : face.current}</Text>
          {!!owner && (
            <View
              style={{
                position: "absolute",
                bottom: 0,
                right: 0,
                borderTopLeftRadius: 10,
                borderBottomRightRadius: 12,
                backgroundColor: pieces[owner - 1],
                paddingHorizontal: 6,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "900" }}>P{owner}</Text>
            </View>
          )}
        </LinearGradient>
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  tile: {
    flex: 1,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: "#ffffff66",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 3px 0 #12112b",
  },
  star: {
    position: "absolute",
    top: 4,
    left: 6,
    color: "#FFE9A4",
    fontSize: 11,
  },
});

export function Brain({
  state: t,
  legal,
  tap,
  motion,
}: {
  state: State;
  legal: number[];
  tap: (i: number) => void;
  motion: boolean;
}) {
  const q = t.quiz && !t.winner ? problem(t) : null;
  const count = t.b.filter(Boolean).length / 2;
  const rim = t.quiz ? "#122943" : "#27204B";
  return (
    <View
      style={{
        padding: 10,
        borderRadius: 26,
        backgroundColor: rim,
        boxShadow: "0 5px 0 #110f26, 0 10px 16px #26183635",
      }}
    >
      {!t.quiz && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            padding: 7,
            marginBottom: 3,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              letterSpacing: 1,
              color: "white",
              fontWeight: "900",
              marginRight: 6,
            }}
          >
            {count}/8 PAIRS
          </Text>
          {range(8).map((i) => (
            <View
              key={i}
              style={{
                flex: 1,
                borderRadius: 5,
                height: 7,
                backgroundColor: i < count ? "#FFDE6B" : "#54457F",
              }}
            />
          ))}
        </View>
      )}
      {t.quiz && (
        <Transition key={t.quiz.round} enabled={motion}>
          <View style={{ paddingVertical: 16, alignItems: "center" }}>
            <Text
              style={{
                color: "#83F9D6",
                fontSize: 13,
                fontWeight: "900",
                letterSpacing: 2,
              }}
            >
              {q
                ? "ROUND " + (1 + Math.floor(t.quiz.round / t.n)) + " / 6"
                : "FINAL SCORE"}
            </Text>
            <Text
              style={{ fontSize: 44, fontWeight: "900", color: "white" }}
              adjustsFontSizeToFit
              numberOfLines={1}
            >
              {q ? q.prompt + " = ?" : t.extra.join(" · ")}
            </Text>
            <View style={{ flexDirection: "row", gap: 5 }}>
              {range(6).map((i) => (
                <View
                  key={i}
                  style={{
                    width: 26,
                    height: 5,
                    borderRadius: 4,
                    backgroundColor:
                      i < Math.floor(t.quiz!.round / t.n)
                        ? "#83F9D6"
                        : i === Math.floor(t.quiz!.round / t.n)
                          ? "#FFDA67"
                          : "#435A76",
                  }}
                />
              ))}
            </View>
          </View>
        </Transition>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {range(q ? 4 : t.quiz ? 0 : 16).map((i) => {
          const owner = t.b[i],
            shown = owner || t.open?.includes(i),
            label = q
              ? String(q.choices[i])
              : shown
                ? faces[t.deck![i] - 1]
                : "?";
          return (
            <View key={i} style={{ width: q ? "50%" : "25%", padding: 4 }}>
              <Feedback
                kind="pop"
                motion={!!q && motion}
                key={q ? t.quiz!.round : i}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    q
                      ? "Answer " + label
                      : "Card " +
                        (i + 1) +
                        (shown ? ", " + label : ", hidden") +
                        (owner ? ", matched" : "")
                  }
                  disabled={!legal.includes(i)}
                  onPress={() => tap(i)}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.8 : 1,
                    transform: [{ scale: pressed ? 0.93 : 1 }],
                  })}
                >
                  {q ? (
                    <LinearGradient
                      colors={keys[i]}
                      style={[
                        styles.tile,
                        { aspectRatio: 1.75, flex: undefined },
                      ]}
                    >
                      <Text
                        style={{
                          position: "absolute",
                          left: 7,
                          top: 6,
                          backgroundColor: "#FFFFFF90",
                          color: rim,
                          fontSize: 11,
                          borderRadius: 8,
                          paddingHorizontal: 5,
                          fontWeight: "900",
                        }}
                      >
                        {"ABCD"[i]}
                      </Text>
                      <Text
                        style={{ fontSize: 32, fontWeight: "900", color: rim }}
                      >
                        {label}
                      </Text>
                    </LinearGradient>
                  ) : (
                    <Card label={label} owner={owner} motion={motion} />
                  )}
                </Pressable>
              </Feedback>
            </View>
          );
        })}
      </View>
    </View>
  );
}
