import * as Splash from "expo-splash-screen";
import Constants from "expo-constants";
import config from "./app.json";
import { LinearGradient } from "expo-linear-gradient";
import { useFonts } from "expo-font";
import { useEffect, useState } from "react";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  View,
  Text,
  Image,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import House from "lucide-react-native/icons/house";
import Users from "lucide-react-native/icons/users";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal";
import Trophy from "lucide-react-native/icons/trophy";
import Undo2 from "lucide-react-native/icons/undo-2";
import Volume2 from "lucide-react-native/icons/volume-2";
import VolumeX from "lucide-react-native/icons/volume-x";
import Pencil from "lucide-react-native/icons/pencil";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { initial, buildRoster, type Draft, type Mode } from "./src/core/roster";
import { Arcade } from "./src/arcade/Arcade";
import { arcade, isArcade, type PlayId } from "./src/arcade/catalog";
import { games, levels } from "./src/games";
import { Transition, useMotion } from "./src/ui/Transition";
import { useEffects } from "./src/ui/effects";
import { Match, Library, Button } from "./src/ui/Match";
import { Avatar, Characters } from "./src/ui/Characters";
import { Seats, Choice } from "./src/ui/Seats";
import { Wifi } from "./src/ui/Wifi";
import { s, ink } from "./src/ui/theme";

Splash.preventAutoHideAsync().catch(() => {});
const pages = {
  home: ["Turntable", "Welcome!", "#FFF84E"],
  players: ["Players", "Game on!", "#CBFF4C"],
  review: ["Your table", "All set!", "#60A5FF"],
  games: ["Turntable", "Playroom", "#CBFF4C"],
  settings: ["Turntable", "Settings", "#BDAAFF"],
  results: ["Turntable", "Results", "#FFAC70"],
} as const;
type Page = keyof typeof pages;
const tabs = [
  ["home", House],
  ["players", Users],
  ["games", LayoutGrid],
  ["settings", SlidersHorizontal],
  ["results", Trophy],
] as const;
const labels = {
  solo: "Solo",
  ai: "1 vs AI",
  local2: "Local",
  local3: "Local",
  local4: "Local",
};
const counts = ["local2", "local3", "local4"] as const;
const circle = {
  width: 50,
  height: 50,
  borderRadius: 30,
  backgroundColor: "white",
  alignItems: "center",
  justifyContent: "center",
} as const;
const subtitle = {
  ...s.text,
  fontSize: 25,
  letterSpacing: -1,
  textAlign: "center",
} as const;
function Hero({ art, size }: { art: number; size: number }) {
  const height = size * (art === 3 ? 0.78 : 0.96);
  return (
    <View
      style={{
        width: size,
        height,
        overflow: "hidden",
        alignSelf: "center",
        marginTop: art === 3 ? -14 : -19,
      }}
    >
      <Image
        source={require("./assets/mascots.png")}
        style={{
          position: "absolute",
          width: size * 2,
          height: size * 2,
          left: -(art % 2) * size,
          top: art === 3 ? -size * 1.19 : 0,
        }}
      />
    </View>
  );
}
function Dock({ page, go }: { page: Page; go: (p: Page) => void }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignSelf: "center",
        alignItems: "center",
        paddingVertical: 10,
      }}
    >
      {tabs.map(([p, Icon]) => {
        const big = p === "games",
          active = page === p;
        return (
          <Pressable
            key={p}
            accessibilityRole="button"
            accessibilityLabel={p}
            accessibilityState={{ selected: active }}
            onPress={() => go(p)}
            style={({ pressed }) => [
              circle,
              {
                width: big ? 58 : 48,
                height: big ? 58 : 48,
                borderWidth: 4,
                borderColor: ink,
                backgroundColor: big ? ink : active ? "#fff84e" : "white",
                marginHorizontal: big ? 14 : -2,
              },
              pressed && s.pressed,
            ]}
          >
            <Icon color={big ? "white" : ink} size={21} strokeWidth={1.8} />
          </Pressable>
        );
      })}
    </View>
  );
}
export default function App() {
  const revision = process.env.EXPO_PUBLIC_REVISION?.slice(0, 7);
  const version = revision
    ? config.expo.version + "-" + revision
    : (Constants.expoConfig?.version ?? config.expo.version);
  const preview = process.env.EXPO_PUBLIC_PREVIEW;
  const [poster, fontError] = useFonts({
    Anton: require("@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf"),
  });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready && (poster || fontError)) Splash.hideAsync().catch(() => {});
  }, [ready, poster, fontError]);
  useEffect(() => {
    const fallback = setTimeout(() => Splash.hideAsync().catch(() => {}), 4000);
    return () => clearTimeout(fallback);
  }, []);
  const [trail, setTrail] = useState<Page[]>(["home"]);
  const page = trail[trail.length - 1];
  const [title, heading, tint] = pages[page];
  const [draft, setDraft] = useState<Draft>(initial);
  const [local, setLocal] = useState<(typeof counts)[number]>("local2");
  const [game, pick] = useState<PlayId | null>(null);
  const [wifi, showWifi] = useState(false);
  const [picker, open] = useState(false);
  const [results, record] = useState<string[]>([]);
  const effects = useEffects(),
    { sound, setSound, cue } = effects;
  const motion = useMotion();
  const { width, height } = useWindowDimensions();
  const size = Math.min(
    width * 0.68,
    height * (height < 700 ? 0.23 : 0.28),
    282,
  );
  const seats = buildRoster(draft).length;
  function go(p: Page) {
    Keyboard.dismiss();
    cue("review");
    setTrail((prev) =>
      prev.includes(p) ? prev.slice(0, prev.indexOf(p) + 1) : [...prev, p],
    );
  }
  function back() {
    Keyboard.dismiss();
    cue("edit");
    setTrail((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }
  useEffect(() => {
    if (game || wifi || page === "home") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  function select(mode: Mode) {
    if (mode !== draft.mode) {
      cue("tap");
      setDraft({ ...draft, mode });
    }
  }
  function play(id: PlayId) {
    cue("review");
    pick(id);
  }
  function action(text: string, press: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={press}
        style={({ pressed }) => [
          s.row,
          {
            backgroundColor: ink,
            borderRadius: 36,
            minHeight: 52,
            alignItems: "center",
            flexWrap: "nowrap",
            justifyContent: "center",
          },
          pressed && s.pressed,
        ]}
      >
        <Text style={[s.text, { color: "white" }]}>{text}</Text>
        {page === "home" ? (
          <ArrowUpRight color="white" size={19} />
        ) : (
          <ArrowRight color="white" size={19} />
        )}
      </Pressable>
    );
  }
  function leaveGame() {
    cue("edit");
    pick(null);
  }
  function saveResult(result: string) {
    if (!game) return;
    const title = isArcade(game) ? arcade[game].title : games[game].title;
    record((prev) => [title + " · " + result, ...prev].slice(0, 20));
  }
  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[
          s.page,
          {
            backgroundColor:
              game && isArcade(game)
                ? arcade[game].color
                : game || wifi
                  ? "white"
                  : tint,
          },
        ]}
        edges={
          game || wifi
            ? ["top", "right", "left", "bottom"]
            : ["top", "right", "left"]
        }
      >
        <StatusBar style={game === "blade" ? "light" : "dark"} />
        {wifi ? (
          <Wifi {...effects} motion={motion} exit={() => showWifi(false)} />
        ) : game && isArcade(game) ? (
          <Arcade
            {...effects}
            id={game}
            motion={motion}
            draft={draft}
            onResult={saveResult}
            exit={leaveGame}
          />
        ) : game ? (
          <Match
            {...effects}
            motion={motion}
            draft={draft}
            id={game}
            onResult={saveResult}
            exit={leaveGame}
          />
        ) : (
          <LinearGradient colors={[tint, "#fff"]} style={{ flex: 1 }}>
            <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
              <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
              >
                <ScrollView
                  key={page}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={[
                    s.body,
                    { gap: 10, paddingTop: 14, paddingBottom: 10, flexGrow: 1 },
                  ]}
                >
                  <View style={[s.row, { justifyContent: "space-between" }]}>
                    {page === "home" ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Choose your character"
                        onPress={() => open(true)}
                        style={circle}
                      >
                        <Avatar id={draft.characters?.[0] ?? 0} />
                      </Pressable>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Back"
                        onPress={back}
                        style={circle}
                      >
                        <Undo2 color={ink} size={20} />
                      </Pressable>
                    )}
                    <View style={{ alignItems: "center", flex: 1 }}>
                      <Text
                        style={[s.text, { fontSize: 22, letterSpacing: -0.8 }]}
                      >
                        {title}
                      </Text>
                      {preview && page === "home" && (
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: "700",
                            color: ink,
                          }}
                        >
                          Preview {version}
                        </Text>
                      )}
                    </View>
                    {page === "review" ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Edit"
                        onPress={() => go("players")}
                        style={circle}
                      >
                        <Pencil color={ink} size={19} />
                      </Pressable>
                    ) : page === "home" || page === "settings" ? (
                      <Pressable
                        accessibilityLabel="Sound"
                        accessibilityRole="switch"
                        accessibilityState={{ checked: sound }}
                        onPress={() => setSound(!sound)}
                        style={circle}
                      >
                        {sound ? (
                          <Volume2 color={ink} />
                        ) : (
                          <VolumeX color={ink} />
                        )}
                      </Pressable>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open settings"
                        style={circle}
                        onPress={() => go("settings")}
                      >
                        <SlidersHorizontal color={ink} size={20} />
                      </Pressable>
                    )}
                  </View>
                  <Transition
                    enabled={motion}
                    gap={page === "players" ? 8 : 12}
                  >
                    <Text
                      accessibilityRole="header"
                      adjustsFontSizeToFit
                      numberOfLines={1}
                      style={{
                        fontFamily: poster ? "Anton" : undefined,
                        fontWeight: poster ? "normal" : "900",
                        textAlign: "center",
                        fontSize: Math.min(width * 0.176, 78),
                        lineHeight: Math.min(width * 0.22, 96),
                        includeFontPadding: false,
                        letterSpacing: -1.6,
                        color: ink,
                        textTransform: "uppercase",
                      }}
                    >
                      {heading}
                    </Text>
                    {page === "home" && (
                      <>
                        <Image
                          source={require("./assets/welcome.png")}
                          onLoadEnd={() => setReady(true)}
                          resizeMode="contain"
                          style={{
                            alignSelf: "center",
                            width: size,
                            height: size,
                            marginTop: -19,
                          }}
                        />
                        <Text style={subtitle}>Ready to play?</Text>
                        {action("Set up a table", () => go("players"))}
                        <View
                          style={[
                            s.row,
                            { justifyContent: "space-around", marginTop: 10 },
                          ]}
                        >
                          {(["checkers", "ludo"] as const).map((id, i) => (
                            <Pressable
                              key={id}
                              accessibilityRole="button"
                              onPress={() => {
                                if (!i && seats > 2) {
                                  setLocal("local2");
                                  select("local2");
                                }
                                play(id);
                              }}
                              style={({ pressed }) => [
                                { width: "45%", alignItems: "center", gap: 4 },
                                pressed && s.pressed,
                              ]}
                            >
                              <Text
                                style={{
                                  position: "absolute",
                                  left: 0,
                                  top: -20,
                                  fontFamily: poster ? "Anton" : undefined,
                                  fontSize: 68,
                                  color: "#509aff",
                                }}
                              >
                                {i + 1}
                              </Text>
                              <View
                                style={{
                                  width: 90,
                                  height: 90,
                                  borderRadius: 20,
                                  borderWidth: 4,
                                  borderColor: "white",
                                  backgroundColor: i ? "#FFF84E" : "#5BA8FF",
                                  transform: [
                                    { rotate: i ? "10deg" : "-10deg" },
                                  ],
                                  overflow: "hidden",
                                  boxShadow: "0 5px 8px #1112",
                                }}
                              >
                                <Image
                                  source={require("./assets/mascots.png")}
                                  style={{
                                    position: "absolute",
                                    width: 164,
                                    height: 164,
                                    top: -82,
                                    left: i ? -82 : 0,
                                  }}
                                />
                              </View>
                              <Text style={s.text}>{games[id].title}</Text>
                              <Text>{i ? "2–4 players" : "2 players"}</Text>
                            </Pressable>
                          ))}
                        </View>
                      </>
                    )}
                    {page === "players" && (
                      <>
                        <Hero art={3} size={size * 0.82} />
                        <Text style={subtitle}>Build your team</Text>
                        <View style={bar}>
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
                          <View style={bar}>
                            {counts.map((m) => (
                              <Choice
                                key={m}
                                label={m.slice(-1) + " players"}
                                selected={draft.mode === m}
                                onPress={() => {
                                  setLocal(m);
                                  select(m);
                                }}
                              />
                            ))}
                          </View>
                        )}
                        {draft.mode === "ai" && (
                          <>
                            <Text
                              style={{ textAlign: "center", fontWeight: "800" }}
                            >
                              Computer level
                            </Text>
                            <View style={bar}>
                              {levels.map((level) => (
                                <Choice
                                  key={level}
                                  label={level}
                                  selected={
                                    (draft.difficulty ?? "Moderate") === level
                                  }
                                  onPress={() => {
                                    cue("tap");
                                    setDraft({ ...draft, difficulty: level });
                                  }}
                                />
                              ))}
                            </View>
                          </>
                        )}
                        <Seats draft={draft} onChange={setDraft} />
                        {action("Review table", () => go("review"))}
                        <Button
                          label="Wi-Fi · Two phones"
                          press={() => showWifi(true)}
                        />
                      </>
                    )}
                    {page === "review" && (
                      <>
                        <Hero art={0} size={size} />
                        <Text style={subtitle}>
                          {draft.mode === "ai"
                            ? (draft.difficulty ?? "Moderate") + " AI"
                            : labels[draft.mode]}{" "}
                          · {seats} {seats === 1 ? "player" : "players"}
                        </Text>
                        <Seats draft={draft} />
                        {action("Choose a game", () => go("games"))}
                      </>
                    )}
                    {page === "games" && <Library draft={draft} pick={play} />}
                    {page === "settings" && (
                      <>
                        <Hero art={3} size={size} />
                        <Text style={[s.label, { textAlign: "center" }]}>
                          Turntable {version} · Build{" "}
                          {Constants.expoConfig?.android?.versionCode}
                        </Text>
                        <Button
                          label={sound ? "Sound on" : "Sound off"}
                          press={() => setSound(!sound)}
                        />
                        <Button
                          label="Choose character"
                          press={() => open(true)}
                        />
                        <Button
                          label="Wi-Fi · Two phones"
                          press={() => showWifi(true)}
                        />
                      </>
                    )}
                    {page === "results" && (
                      <>
                        <Hero art={1} size={size} />
                        <Text style={subtitle}>
                          {results.length
                            ? "Recent local matches"
                            : "No scores yet"}
                        </Text>
                        {results.map((result, i) => (
                          <Text
                            key={i}
                            style={[
                              s.text,
                              {
                                backgroundColor: "white",
                                borderRadius: 22,
                                padding: 16,
                              },
                            ]}
                          >
                            {result}
                          </Text>
                        ))}
                        {action("Choose a game", () => go("games"))}
                      </>
                    )}
                  </Transition>
                </ScrollView>
                <Dock page={page} go={go} />
              </KeyboardAvoidingView>
            </SafeAreaView>
            {picker && (
              <Characters
                draft={draft}
                seat={0}
                close={() => open(false)}
                change={setDraft}
              />
            )}
          </LinearGradient>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const bar = {
  flexDirection: "row",
  backgroundColor: "#ffffff88",
  borderRadius: 34,
  padding: 3,
} as const;
