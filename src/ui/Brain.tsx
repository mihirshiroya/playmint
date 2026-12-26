import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { faces, problem } from "../games/brain";
import { range, type State } from "../games/base";
import { Transition } from "./Transition";
import { pieces } from "./Board";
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
                      i * t.n < t.quiz!.round ? "#83F9D6" : "#435A76",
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
          const colors: [string, string] = q
            ? ["#B0FBEA", "#73EACF"]
            : shown
              ? ["#FFFFFF", "#FFF4DA"]
              : ["#9E80FF", "#6542DB"];
          return (
            <View key={i} style={{ width: q ? "50%" : "25%", padding: 4 }}>
              <Transition enabled={motion} key={q ? t.quiz!.round : label}>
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
                  <LinearGradient
                    colors={colors}
                    style={{
                      aspectRatio: q ? 1.75 : 0.93,
                      borderRadius: 15,
                      borderWidth: 2,
                      borderColor: owner ? pieces[owner - 1] : "#ffffff55",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 3px 0 #12112b",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: q ? 30 : 28,
                        fontWeight: "900",
                        color: q ? rim : "white",
                      }}
                    >
                      {label}
                    </Text>
                    {!!owner && (
                      <View
                        style={{
                          position: "absolute",
                          right: 3,
                          bottom: 3,
                          width: 11,
                          height: 11,
                          borderRadius: 9,
                          backgroundColor: pieces[owner - 1],
                        }}
                      />
                    )}
                  </LinearGradient>
                </Pressable>
              </Transition>
            </View>
          );
        })}
      </View>
    </View>
  );
}
