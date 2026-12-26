import { LinearGradient } from "expo-linear-gradient";
import { useFonts } from "expo-font";
import { Image } from "react-native";
import palettes from "./palettes.json";
import { Marble } from "./Surface";
import { Tiles } from "./Tiles";
import { from, pack } from "../games/axial";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { buildRoster, type Draft } from "../core/roster";
import { catalog } from "../core/registry";
import { games, choose, type Id } from "../games";
import { start, move } from "../games/base";
import { jump } from "../games/strategy";
import { Die } from "./Die";
import { Board, marks, pieces } from "./Board";
import { s, ink, paper } from "./theme";
import { Transition } from "./Transition";
import type { useEffects } from "./effects";

type Effects = ReturnType<typeof useEffects>;
export function Button({
  label,
  press,
  primary = false,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => [
        primary
          ? [
              s.action,
              {
                backgroundColor: "#0B0B11",
                borderRadius: 40,
                borderBottomWidth: 0,
              },
            ]
          : [
              s.choice,
              {
                backgroundColor: "white",
                borderRadius: 32,
                boxShadow: "0 2px 6px #25153714",
              },
            ],
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.text, primary && { color: paper }]}>{label}</Text>
    </Pressable>
  );
}
const icons: Record<Id, string> = {
  hex: "⬡",
  havannah: "✧",
  chinese: "☆",
  drift: "●",
  orbit: "◎",
  bloom: "✿",
  pulse: "≈",
  market: "⚓",
  flock: "☁",
  tic: "×○",
  checkers: "♛",
  four: "●●",
  gomoku: "✳",
  go: "◉",
  reversi: "◐",
  sea: "⚓",
  dots: "⁙",
  ultimate: "⊞",
  ludo: "⚄",
  snakes: "↗",
};
export function Library({
  draft,
  pick,
}: {
  draft: Draft;
  pick: (id: Id) => void;
}) {
  const all = catalog.filter((entry) => entry.modes.includes(draft.mode));
  return (
    <>
      <Text style={s.label}>
        {all.length} GAMES ·{" "}
        {draft.mode === "solo" ? "PRACTICE BOTH SIDES" : "PICK A BOARD"}
      </Text>
      {all.map(({ id, title }, i) => {
        const g = games[id as Id];
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={() => pick(id as Id)}
            style={({ pressed }) => [s.seat, pressed && s.pressed]}
          >
            <View
              style={[
                s.chip,
                { backgroundColor: pieces[i % 4], width: 54, height: 54 },
              ]}
            >
              <Text style={{ fontSize: 21, fontWeight: "900", color: ink }}>
                {icons[id as Id]}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={s.text}>{title}</Text>
              <Text style={s.label}>
                {"map" in g
                  ? g.map.cells.length + " SPACES"
                  : id === "dots"
                    ? "4 × 4 BOXES"
                    : g.w + " × " + g.h}{" "}
                · {g.multi ? "2–4" : "2"} PLAYERS
              </Text>
            </View>
            <Text style={s.text}>›</Text>
          </Pressable>
        );
      })}
    </>
  );
}
export function Match({
  link,
  id,
  draft,
  exit,
  motion,
  cue,
  sound,
  setSound,
}: {
  link?: import("../network/session").Link;
  id: Id;
  draft: Draft;
  exit: () => void;
  motion: boolean;
} & Effects) {
  const [poster] = useFonts({
    Anton: require("@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf"),
  });
  const [rules, showRules] = useState(false);
  const tint = [
    "#CBFF4C",
    "#FFA569",
    "#FFA1DC",
    "#66A8FF",
    "#FFF84E",
    "#BEACFF",
    "#69EECD",
  ][Object.keys(games).indexOf(id) % 7];
  const g = games[id],
    names = buildRoster(draft).map((x) => x.name);
  if (names.length === 1) names.push("Side 2");
  const fresh = () => start(g, names.length);
  const [localState, set] = useState(fresh);
  const t = link?.state ?? localState;
  const [selected, select] = useState(-1);
  const [zoom, setZoom] = useState(false);
  const [paused, pause] = useState(false);
  const privateGame = !link && id === "sea" && draft.mode !== "ai";
  const [hidden, hide] = useState(privateGame);
  const bot = t.turn === 2 && draft.mode === "ai" && !t.winner;
  const options = useMemo(() => (t.winner ? [] : g.moves(t)), [g, t]);
  const legal =
    bot || hidden || paused || (link && link.seat !== t.turn) ? [] : options;
  const lock = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  function act(i: number) {
    if (lock.current || paused || hidden || t.winner) return;
    if (link) {
      if (link.seat === t.turn && legal.includes(i)) {
        lock.current = true;
        link.send(i);
      }
      return;
    }
    const next = move(g, t, i);
    if (t === next) return;
    lock.current = true;
    feedback(next, i);
    set(next);
  }
  function feedback(next: typeof t, i: number) {
    cue(
      next.winner
        ? "win"
        : id === "snakes" || (id === "ludo" && i === -1)
          ? "dice"
          : /Captur|Hit|Flipped|Claimed/.test(next.message)
            ? "capture"
            : "tap",
    );
    select(next.target >= 0 && id === "checkers" ? next.target : -1);
    hide(privateGame && !next.winner);

    if (next.winner || privateGame)
      scroll.current?.scrollTo({ y: 0, animated: motion });
  }
  useEffect(() => {
    lock.current = false;
    if (link && link.action !== null) feedback(t, link.action);
  }, [t]);
  useEffect(() => {
    if (!bot || paused) return;
    const timer = setTimeout(() => act(choose(g, t)), 550);
    return () => clearTimeout(timer);
  }, [t, paused]);
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      pause((x) => !x);
      return true;
    });
    const app = AppState.addEventListener("change", (status) => {
      if (status !== "active") pause(true);
    });
    return () => {
      back.remove();
      app.remove();
    };
  }, []);
  function tap(i: number) {
    if ("map" in g && g.pair) {
      if (legal.some((m) => from(m) === i)) {
        select(selected === i ? -1 : i);
        cue("tap");
      } else act(pack(selected, i));
      return;
    }
    if (id === "checkers") {
      if (options.some((m) => Math.floor(m / 64) === i)) {
        select(i);
        cue("tap");
        return;
      }
      act(selected * 64 + i);
    } else act(i);
  }
  const board = {
    id,
    state:
      id === "sea" && (link || draft.mode === "ai")
        ? { ...t, turn: link?.seat ?? 1 }
        : t,
    selected,
    legal,
    tap,
    zoom,
    motion,
  };
  const name = (n: number) => marks[n - 1] + " " + names[n - 1];
  const status =
    t.winner === -1
      ? "Draw"
      : t.winner
        ? name(t.winner) + " wins!"
        : name(t.turn) + (bot ? " is thinking…" : " to play");
  const race = id === "snakes" || id === "ludo";
  return (
    <LinearGradient colors={[tint, "#FFFFFF"]} style={{ flex: 1 }}>
      <ScrollView ref={scroll} contentContainerStyle={s.body}>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Match options"
            onPress={() => pause(!paused)}
            style={({ pressed }) => [
              {
                width: 48,
                height: 48,
                borderRadius: 30,
                backgroundColor: "white",
                alignItems: "center",
                justifyContent: "center",
              },
              pressed && s.pressed,
            ]}
          >
            <Text style={{ fontSize: 24 }}>↶</Text>
          </Pressable>
          <Text style={[s.text, { color: "#111" }]}>
            {link
              ? "Wi-Fi · P" + link.seat
              : draft.mode === "ai"
                ? "1 vs AI"
                : draft.mode === "solo"
                  ? "Practice"
                  : "Local match"}
          </Text>
          <View style={{ width: 88, flexDirection: "row" }}>
            <Button
              label={paused ? "Resume" : "Menu"}
              press={() => pause(!paused)}
            />
          </View>
        </View>
        <Text
          accessibilityRole="header"
          style={{
            textAlign: "center",
            fontFamily: poster ? "Anton" : undefined,
            fontWeight: poster ? "400" : "900",
            fontSize: Math.min(56, Math.floor(570 / g.title.length)),
            textTransform: "uppercase",
            color: "#0E0D16",
            letterSpacing: -0.8,
          }}
        >
          {g.title}
        </Text>
        {paused ? (
          <>
            <Text style={s.title}>Paused</Text>
            <Text style={s.text}>{g.help}</Text>
            <Button
              label={sound ? "Mute sound" : "Enable sound"}
              press={() => setSound(!sound)}
            />
            <Text style={s.label}>LEAVING ENDS THIS MATCH</Text>
            <Button label="Leave match" press={exit} />
          </>
        ) : hidden ? (
          <>
            <Text style={s.title}>Pass to {names[t.turn - 1]}</Text>
            <Text style={s.text}>Keep your fleet out of sight.</Text>
            <Button primary label="Reveal board" press={() => hide(false)} />
          </>
        ) : (
          <>
            <View style={s.row}>
              {names.map((player, i) => {
                const active = (t.winner || t.turn) === i + 1;
                const mono = ["reversi", "go", "gomoku"].includes(id);
                const shade = mono
                  ? i
                    ? "#F6F4ED"
                    : "#252739"
                  : id === "four" && i === 1
                    ? "#FFCF2F"
                    : pieces[i];
                return (
                  <View
                    key={i}
                    style={{
                      flexBasis: "46%",
                      flexGrow: 1,
                      borderRadius: 32,
                      borderWidth: 2,
                      borderColor: active ? "#0A0815" : "transparent",
                      backgroundColor: "white",
                      padding: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 7,
                    }}
                  >
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 19,
                        backgroundColor: shade,
                        overflow: "hidden",
                      }}
                    >
                      <Image
                        source={require("../../assets/mascots.png")}
                        style={{
                          position: "absolute",
                          width: 91,
                          height: 91,
                          left: i % 2 ? -49 : -3,
                          top: i === 0 ? -47 : i === 3 ? -56 : -2,
                        }}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{ fontWeight: "800", color: ink, fontSize: 15 }}
                      >
                        {player}
                      </Text>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          flexWrap: "wrap",
                        }}
                      >
                        <Marble color={shade} size={11} />
                        <Text style={{ fontSize: 12, color: ink }}>
                          {mono ? (i ? "White" : "Black") : "Seat " + (i + 1)}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
            <View
              style={{
                backgroundColor: palettes[id].rim,
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 11,
                gap: 4,
              }}
            >
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: paper, fontSize: 18, fontWeight: "900" }}
              >
                {status}
              </Text>
              {race && t.message.startsWith("Rolled") && (
                <Die value={Number(t.message[7])} turn={t} motion={motion} />
              )}
              {!!t.message && (
                <Text style={{ color: paper, fontSize: 16 }}>{t.message}</Text>
              )}
              {!t.winner && id === "checkers" && (
                <Text style={{ color: paper }}>
                  {jump(options[0]) ? "Jump required · " : ""}
                  {selected < 0
                    ? "Select a highlighted piece"
                    : "Choose a landing square"}
                </Text>
              )}
            </View>
            {!!t.winner && (
              <Transition enabled={motion}>
                <View style={s.row}>
                  {!link && (
                    <Button
                      label="Rematch"
                      press={() => {
                        cue("review");
                        set(fresh());
                        select(-1);
                        hide(privateGame);
                      }}
                    />
                  )}
                  <Button label="Games" press={exit} />
                </View>
              </Transition>
            )}
            {race && (
              <View style={s.row}>
                {names.map((n, i) => (
                  <Text
                    key={i}
                    style={[
                      s.text,
                      {
                        backgroundColor: pieces[i],
                        padding: 6,
                        borderRadius: 9,
                      },
                    ]}
                  >
                    {name(i + 1)} ·{" "}
                    {id === "snakes"
                      ? t.extra[i]
                      : t.extra.slice(i * 4, i * 4 + 4).filter((x) => x === 56)
                          .length + "/4"}
                  </Text>
                ))}
              </View>
            )}
            {race &&
              !!legal.length &&
              (id === "ludo" && t.roll ? (
                <View style={s.row}>
                  {legal.map((i) => (
                    <Button
                      key={i}
                      label={"Token " + ((i % 4) + 1)}
                      press={() => act(i)}
                    />
                  ))}
                </View>
              ) : (
                <Button primary label="Roll dice" press={() => act(legal[0])} />
              ))}
            {id === "sea" && (
              <Text style={s.label}>
                TARGETS ·{" "}
                {t.shots[board.state.turn - 1].filter((x) => x === 2).length}/17
                HITS
              </Text>
            )}
            {"map" in g ? (
              <>
                <Tiles {...board} game={g} />
                {g.pair && !!legal.length && (
                  <Text style={s.label}>
                    {selected < 0
                      ? "SELECT A PIECE"
                      : "CHOOSE A GREEN DESTINATION"}
                  </Text>
                )}
              </>
            ) : (
              <Board {...board} />
            )}
            {id === "sea" && (
              <>
                <Text style={s.label}>YOUR FLEET</Text>
                <Board {...board} defense />
              </>
            )}
            <View style={s.row}>
              {(g.w >= 8 || "map" in g) && (
                <Button
                  label={zoom ? "Fit board" : "Zoom in"}
                  press={() => setZoom(!zoom)}
                />
              )}
              {id === "go" && legal.includes(361) && (
                <Button label="Pass" press={() => act(361)} />
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: rules }}
              onPress={() => showRules(!rules)}
              style={({ pressed }) => [
                {
                  minHeight: 52,
                  backgroundColor: "white",
                  padding: 16,
                  borderRadius: 24,
                  gap: 10,
                },
                pressed && s.pressed,
              ]}
            >
              <Text style={s.text}>{rules ? "−" : "+"} How to play</Text>
              {rules && (
                <Text style={{ color: ink, fontSize: 16, lineHeight: 23 }}>
                  {g.help}
                </Text>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}
