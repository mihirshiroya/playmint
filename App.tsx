import { LinearGradient } from "expo-linear-gradient";
import { useFonts } from "expo-font";
import { Image } from "react-native";
import { Wifi } from "./src/ui/Wifi";
import { Button } from "./src/ui/Match";
import { Match, Library } from "./src/ui/Match";
import type { Id } from "./src/games";
import { Transition, useMotion } from "./src/ui/Transition";
import { useEffect, useState } from "react";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { initial, type Draft, type Mode } from "./src/core/roster";
import { Choice, Seats } from "./src/ui/Seats";
import { colors, s, green } from "./src/ui/theme";
import { useEffects } from "./src/ui/effects";

const labels = {
  solo: "Solo",
  ai: "1 vs AI",
  local2: "Local",
  local3: "Local",
  local4: "Local",
};
const counts = ["local2", "local3", "local4"] as const;
export default function App() {
  const [poster] = useFonts({
    Anton: require("@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf"),
  });
  const [game, pick] = useState<Id | null>(null);
  const [wifi, showWifi] = useState(false);
  const motion = useMotion();
  const [draft, setDraft] = useState<Draft>(initial);
  const [local, setLocal] = useState<(typeof counts)[number]>("local2");
  const [review, setReview] = useState(false);
  const { cue, sound, setSound } = useEffects();
  function select(mode: Mode) {
    if (mode === draft.mode) return;
    cue("tap");
    setDraft({ ...draft, mode });
  }
  function navigate(next: boolean) {
    Keyboard.dismiss();
    cue(next ? "review" : "edit");
    setReview(next);
  }
  useEffect(() => {
    if (!review || game) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      navigate(false);
      return true;
    });
    return () => back.remove();
  });
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.page}>
        <StatusBar style="dark" />
        {wifi ? (
          <Wifi
            exit={() => showWifi(false)}
            motion={motion}
            cue={cue}
            sound={sound}
            setSound={setSound}
          />
        ) : game ? (
          <Match
            id={game}
            draft={draft}
            cue={cue}
            motion={motion}
            sound={sound}
            setSound={setSound}
            exit={() => {
              cue("edit");
              pick(null);
            }}
          />
        ) : (
          <LinearGradient
            colors={[review ? "#CBFF4C" : "#FFF84E", "#fff"]}
            style={{ flex: 1 }}
          >
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              <ScrollView
                key={String(review)}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={s.body}
              >
                <View style={[s.row, { justifyContent: "space-between" }]}>
                  <View style={s.row}>
                    <View style={{ flexDirection: "row", paddingLeft: 7 }}>
                      {colors.slice(0, 3).map((backgroundColor) => (
                        <View
                          key={backgroundColor}
                          style={{
                            backgroundColor,
                            width: 20,
                            height: 20,
                            borderRadius: 12,
                            marginLeft: -7,
                            borderWidth: 1,
                            borderColor: "#192F2C",
                          }}
                        />
                      ))}
                    </View>
                    <Text style={s.text}>Turntable</Text>
                  </View>
                  <Pressable
                    accessibilityLabel="Sound"
                    accessibilityRole="switch"
                    accessibilityState={{ checked: sound }}
                    onPress={() => setSound(!sound)}
                    style={{ minHeight: 48, justifyContent: "center" }}
                  >
                    <Text style={[s.text, { color: green }]}>
                      Sound {sound ? "on" : "off"}
                    </Text>
                  </Pressable>
                </View>
                <Transition enabled={motion} reverse={!review}>
                  <Text
                    accessibilityRole="header"
                    style={[
                      s.title,
                      {
                        fontSize: 56,
                        fontWeight: poster ? "normal" : "900",
                        fontFamily: poster ? "Anton" : undefined,
                        textAlign: "center",
                        textTransform: "uppercase",
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {review ? "Your table" : "Set the table"}
                  </Text>
                  <View
                    style={{
                      alignSelf: "center",
                      marginTop: -24,
                      overflow: "hidden",
                      width: 147,
                      height: 119,
                    }}
                  >
                    <Image
                      source={require("./assets/mascots.png")}
                      style={{
                        width: 294,
                        height: 294,
                        left: review ? -147 : 0,
                        top: review ? -170 : -11,
                      }}
                    />
                  </View>
                  {review ? (
                    <Text style={s.text}>
                      {labels[draft.mode]} ·{" "}
                      {draft.mode === "solo"
                        ? "1 seat"
                        : draft.mode === "ai"
                          ? "2 seats"
                          : local.slice(-1) + " seats"}
                    </Text>
                  ) : (
                    <>
                      <Text style={s.label}>PLAY MODE</Text>
                      <View style={s.row}>
                        {(["solo", "ai", local] as const).map((m) => (
                          <Choice
                            key={m}
                            label={labels[m]}
                            selected={draft.mode === m}
                            onPress={() => select(m)}
                          />
                        ))}
                      </View>
                      {draft.mode === local && (
                        <>
                          <Text style={s.label}>PLAYERS</Text>
                          <View style={s.row}>
                            {counts.map((m) => (
                              <Choice
                                key={m}
                                label={m.slice(-1)}
                                selected={local === m}
                                onPress={() => {
                                  setLocal(m);
                                  select(m);
                                }}
                              />
                            ))}
                          </View>
                        </>
                      )}
                      <Text style={s.label}>NAMES · OPTIONAL</Text>
                    </>
                  )}
                  <Transition key={draft.mode} enabled={motion && !review}>
                    <Seats
                      draft={draft}
                      onChange={review ? undefined : setDraft}
                    />
                  </Transition>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigate(!review)}
                    style={({ pressed }) => [s.action, pressed && s.pressed]}
                  >
                    <Text style={[s.text, { color: "white" }]}>
                      {review ? "Edit" : "Review table"}
                    </Text>
                  </Pressable>
                  {!review && (
                    <Button
                      label="Wi-Fi · Two phones"
                      press={() => showWifi(true)}
                    />
                  )}
                  {review && (
                    <Library
                      draft={draft}
                      pick={(id) => {
                        cue("review");
                        pick(id);
                      }}
                    />
                  )}
                </Transition>
              </ScrollView>
            </KeyboardAvoidingView>
          </LinearGradient>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
