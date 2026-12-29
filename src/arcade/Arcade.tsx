import { useEffect, useRef, useState } from "react";
import {
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Pause from "lucide-react-native/icons/pause";
import Volume2 from "lucide-react-native/icons/volume-2";
import VolumeX from "lucide-react-native/icons/volume-x";
import { useFonts } from "expo-font";
import type { ArcadeLink } from "../network/arcade";
import { buildRoster, type Draft } from "../core/roster";
import type { useEffects } from "../ui/effects";
import { resultTone } from "../ui/sounds";
import { Transition } from "../ui/Transition";
import { ink, s } from "../ui/theme";
import { arcade, type ArcadeId } from "./catalog";
import { Blade } from "./Blade";
import { Sumo } from "./Sumo";
import { BladeIcon, SumoIcon } from "./SumoArt";
import { useArcadeAudio } from "./audio";
import type { ArcadeProps } from "./types";

type Props = ReturnType<typeof useEffects> & {
  id: ArcadeId;
  motion: boolean;
  exit: () => void;
  draft: Draft;
  net?: ArcadeLink;
  onResult?: (result: string) => void;
};
export function Arcade({
  id,
  motion,
  draft,
  net,
  exit,
  onResult,
  ...effects
}: Props) {
  const [poster] = useFonts({
    Anton: require("@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf"),
  });
  const [localPause, setPause] = useState(false);
  const [peerPause, setPeerPause] = useState(false);
  const [result, setResult] = useState<{
    title: string;
    summary: string;
  } | null>(null);
  const [round, rematch] = useState(0);
  const ended = useRef(false);
  const { sound, setSound, cue } = effects;
  const play = useArcadeAudio(id, effects);
  const { title, color } = arcade[id];
  const sumo = id === "sumo";
  const Game = sumo ? Sumo : Blade;
  const Illustration = sumo ? SumoIcon : BladeIcon;
  const mode =
    draft.mode === "solo" || draft.mode === "ai" ? draft.mode : "local2";
  const soloRun = !sumo && mode === "solo";
  const seats = buildRoster(draft);
  const names: [string, string] = [seats[0].name, seats[1]?.name ?? "Computer"];
  const paused = localPause || peerPause;
  const face = poster
    ? { fontFamily: "Anton" }
    : { fontWeight: "900" as const };
  const perspective = net?.seat ?? (mode !== "local2" ? 1 : undefined);

  function pause(value: boolean) {
    setPause(value);
    net?.setPaused(value);
  }
  useEffect(() => net?.onPause(setPeerPause), [net]);
  useEffect(() => {
    const app = AppState.addEventListener("change", (state) => {
      if (state !== "active" && !ended.current) pause(true);
    });
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (ended.current) exit();
      else pause(!localPause);
      return true;
    });
    return () => {
      app.remove();
      back.remove();
    };
  }, [net, localPause, exit]);

  const finish: ArcadeProps["finish"] = (winner, summary) => {
    if (ended.current) return;
    ended.current = true;
    const heading = soloRun
      ? winner === 1
        ? "All clear!"
        : "Run over"
      : winner === -1
        ? "Draw"
        : names[winner - 1] + " wins!";
    setResult({ title: heading, summary });
    cue(resultTone(winner, perspective));
    onResult?.(heading + " · " + summary);
  };
  const instructions = sumo
    ? "Drag to steer. Hold to charge, then release to dash. Tap for a quick push. Force your rival out of the ring three times to win."
    : "Tap to throw. Each knife earns one point. Slice an apple for two extra. Hit a blade and your turn ends. " +
      (soloRun
        ? "Clear all five targets."
        : "Highest score after three rounds wins.");
  return (
    <View style={{ flex: 1, backgroundColor: color }}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pause game"
          style={styles.circle}
          onPress={() => pause(true)}
        >
          <Pause size={20} fill={ink} color={ink} />
        </Pressable>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            face,
            {
              flex: 1,
              textAlign: "center",
              fontSize: 28,
              letterSpacing: 0.5,
              color: sumo ? ink : "#FFF9DB",
              textTransform: "uppercase",
            },
          ]}
        >
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sound ? "Mute sound" : "Enable sound"}
          style={styles.circle}
          onPress={() => setSound(!sound)}
        >
          {sound ? (
            <Volume2 size={22} color={ink} />
          ) : (
            <VolumeX size={22} color={ink} />
          )}
        </Pressable>
      </View>
      <View
        style={{ flex: 1 }}
        pointerEvents={paused || result ? "none" : "auto"}
        accessibilityElementsHidden={paused || !!result}
        importantForAccessibility={
          paused || result ? "no-hide-descendants" : "auto"
        }
      >
        <Game
          key={round}
          paused={paused || !!result}
          net={net}
          difficulty={draft.difficulty ?? "Moderate"}
          mode={mode}
          names={names}
          motion={motion}
          cue={play}
          finish={finish}
        />
      </View>
      {(paused || result) && (
        <ScrollView
          accessibilityViewIsModal
          style={[StyleSheet.absoluteFill, { backgroundColor: "#080A1CBF" }]}
          contentContainerStyle={styles.shade}
        >
          <Transition enabled={motion}>
            <View style={styles.sheet}>
              <View style={styles.badge}>
                <Illustration size={88} />
              </View>
              <Text style={styles.kicker}>
                {title.toUpperCase()}
                {net ? "  ·  P" + net.seat : ""}
              </Text>
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                style={[face, styles.heading]}
              >
                {result?.title ?? (localPause ? "Paused" : "Rival paused")}
              </Text>
              <Text style={styles.help}>{result?.summary ?? instructions}</Text>
              {result ? (
                !net && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.primary}
                    onPress={() => {
                      ended.current = false;
                      setResult(null);
                      setPause(false);
                      rematch((value) => value + 1);
                      cue("review");
                    }}
                  >
                    <Text style={s.text}>
                      {soloRun ? "Try again" : "Rematch"}
                    </Text>
                  </Pressable>
                )
              ) : localPause ? (
                <Pressable
                  accessibilityRole="button"
                  style={styles.primary}
                  onPress={() => pause(false)}
                >
                  <Text style={s.text}>Resume</Text>
                </Pressable>
              ) : (
                <Text style={styles.kicker}>WAITING FOR THE OTHER PHONE</Text>
              )}
              <Pressable
                accessibilityRole="button"
                style={styles.exit}
                onPress={exit}
              >
                <Text style={s.text}>
                  {result ? (net ? "Leave room" : "Games") : "Leave match"}
                </Text>
              </Pressable>
            </View>
          </Transition>
        </ScrollView>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  circle: {
    borderRadius: 25,
    height: 44,
    width: 44,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 3px 0 #17142635",
  },
  shade: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    paddingTop: 60,
    width: "100%",
    maxWidth: 450,
    alignSelf: "center",
  },
  sheet: {
    backgroundColor: "white",
    borderRadius: 32,
    padding: 22,
    gap: 10,
    alignItems: "center",
    borderWidth: 2,
    borderColor: ink,
    boxShadow: "0 6px 0 #111",
  },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 26,
    borderColor: "white",
    borderWidth: 4,
    overflow: "hidden",
    marginTop: -65,
    transform: [{ rotate: "-8deg" }],
    boxShadow: "0 4px 10px #13172835",
  },
  kicker: {
    fontSize: 12,
    letterSpacing: 1.4,
    fontWeight: "900",
    textAlign: "center",
    color: "#534D65",
  },
  heading: {
    fontSize: 38,
    textAlign: "center",
    color: ink,
    textTransform: "uppercase",
  },
  help: {
    textAlign: "center",
    fontWeight: "600",
    fontSize: 16,
    lineHeight: 23,
    color: "#373345",
    marginBottom: 8,
  },
  primary: {
    width: "100%",
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#CBFF4C",
    borderRadius: 30,
    borderWidth: 2,
    borderColor: ink,
    boxShadow: "0 3px 0 #111",
  },
  exit: {
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
});
