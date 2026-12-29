import { ChessBoard, ChessHistory, Taken } from "./ChessBoard";
import { ChessIcon } from "./ChessPieces";
import { actionTone, resultTone } from "./sounds";
import { Avatar } from "./Characters";
import { Brain } from "./Brain";
import { LinearGradient } from "expo-linear-gradient";
import { useFonts } from "expo-font";
import { Image } from "react-native";
import palettes from "./palettes.json";
import order from "./boardOrder.json";
import { Feedback, Marble } from "./Surface";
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
import { type PlayId, isArcade } from "../arcade/catalog";
import { BladeIcon, SumoIcon } from "../arcade/SumoArt";
import { catalog } from "../core/registry";
import { games, choose, type Id } from "../games";
import { start, move, RESIGN } from "../games/base";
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
  chess: "♞",
  memory: "✦",
  math: "±",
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
  pick: (id: PlayId) => void;
}) {
  const [filter, setFilter] = useState("All");
  const featured = [
    "chess",
    "checkers",
    "sumo",
    "blade",
    "ludo",
    "tic",
    "four",
  ];
  const all = catalog
    .filter((entry) => entry.modes.includes(draft.mode))
    .sort(
      (a, b) =>
        (featured.indexOf(a.id) + 1 || 99) - (featured.indexOf(b.id) + 1 || 99),
    );
  const visible = all.filter(({ id, modes }) => {
    if (filter === "All") return true;
    if (filter === "Arcade") return isArcade(id);
    if (isArcade(id)) return false;
    return modes.includes("local4") === (filter === "2–4 players");
  });
  const filters = all.some(({ id }) => isArcade(id))
    ? ["All", "Arcade", "2 only", "2–4 players"]
    : ["All"];
  return (
    <>
      <View style={[s.row, { justifyContent: "center", marginBottom: 12 }]}>
        {filters.map((f) => (
          <Pressable
            key={f}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === f }}
            onPress={() => setFilter(f)}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 14,
              borderRadius: 32,
              backgroundColor: f === filter ? ink : "white",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: f === filter ? "white" : ink,
              }}
            >
              {f === "All" ? "All " + all.length : f}
            </Text>
          </Pressable>
        ))}
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          rowGap: 24,
        }}
      >
        {visible.map(({ id, title, modes }, i) => {
          const tile = order.indexOf(id);
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={title}
              onPress={() => pick(id as PlayId)}
              style={({ pressed }) => [
                { width: "48%", alignItems: "center", gap: 6 },
                pressed && s.pressed,
              ]}
            >
              <Text
                style={{
                  position: "absolute",
                  left: 0,
                  top: -16,
                  fontSize: 64,
                  letterSpacing: -5,
                  color: "#509AFF",
                  fontWeight: "900",
                }}
              >
                {i + 1}
              </Text>
              <View
                style={{
                  backgroundColor: pieces[i % 4],
                  width: 100,
                  height: 100,
                  borderRadius: 20,
                  overflow: "hidden",
                  borderWidth: 4,
                  borderColor: "white",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: [{ rotate: i % 2 ? "9deg" : "-9deg" }],
                  boxShadow: "0 6px 10px #24184729",
                }}
              >
                {tile >= 0 && (
                  <Image
                    source={require("../../assets/boards.png")}
                    style={{
                      position: "absolute",
                      width: 460,
                      height: 368,
                      left: -92 * (tile % 5),
                      top: -92 * Math.floor(tile / 5),
                    }}
                  />
                )}
                {id === "sumo" && <SumoIcon size={92} />}
                {id === "blade" && <BladeIcon size={92} />}
                {id === "chess" && <ChessIcon />}
                {tile < 0 && !isArcade(id) && id !== "chess" && (
                  <Text style={{ fontSize: 38, fontWeight: "900", color: ink }}>
                    {id === "memory" ? "🍓" : icons[id as Id]}
                  </Text>
                )}
              </View>
              <View style={{ gap: 4, alignItems: "center" }}>
                <Text style={[s.text, { textAlign: "center" }]}>{title}</Text>
                <Text style={{ fontSize: 14, color: ink }}>
                  {isArcade(id)
                    ? "Arcade · 1–2"
                    : modes.includes("local4")
                      ? "2–4"
                      : "2"}{" "}
                  players
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}
export function Match({
  onResult,
  link,
  id,
  draft,
  exit,
  motion,
  cue,
  sound,
  setSound,
}: {
  onResult?: (outcome: string) => void;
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
  const [resigning, confirmResign] = useState(false);
  const [flipped, flip] = useState(link?.seat === 2);
  const [zoom, setZoom] = useState(false);
  const [paused, pause] = useState(false);
  const privateGame = !link && id === "sea" && draft.mode !== "ai";
  const [hidden, hide] = useState(privateGame);
  const perspective = link?.seat ?? (draft.mode === "ai" ? 1 : undefined);
  const bot = t.turn === 2 && draft.mode === "ai" && !t.winner;
  const options = useMemo(() => (t.winner ? [] : g.moves(t)), [g, t]);
  useEffect(() => {
    if (!sound || paused || id !== "snakes" || !t.die) return;
    const shifts = t.message.match(/(\d+) → (\d+)/);
    const tone = t.winner
      ? resultTone(t.winner, perspective)
      : shifts
        ? Number(shifts[1]) < Number(shifts[2])
          ? "climb"
          : "slide"
        : t.message.includes("Overshot")
          ? "miss"
          : "hop";
    const timer = setTimeout(
      () => cue(tone),
      590 + (motion && (shifts || t.winner) ? t.roll * 135 : 0),
    );
    return () => clearTimeout(timer);
  }, [t, sound, paused, motion, id]);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!motion || !t.die || paused) {
      setMoving(false);
      return;
    }
    const ms =
      id === "snakes"
        ? 590 + t.roll * 135 + (t.message.includes("→") ? 440 : 0)
        : t.message.startsWith("Rolled")
          ? 590
          : Math.max(1, t.die.value) * 135;
    setMoving(true);
    const timer = setTimeout(() => setMoving(false), ms);
    return () => clearTimeout(timer);
  }, [t, motion, paused]);
  // Keep the reveal timer local so both peers replay only real card taps.
  const [concealed, conceal] = useState<typeof t | null>(null);
  const miss = id === "memory" && t.open?.length === 2;
  const revealing = miss && concealed !== t;
  useEffect(() => {
    if (!revealing || paused) return;
    const timeout = setTimeout(() => conceal(t), 950);
    return () => clearTimeout(timeout);
  }, [revealing, t, paused]);
  const legal =
    bot ||
    revealing ||
    moving ||
    hidden ||
    paused ||
    (link && link.seat !== t.turn)
      ? []
      : options;
  const lock = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  function act(i: number) {
    if (lock.current || paused || hidden || t.winner) return;
    if (link) {
      if (
        link.seat === t.turn &&
        (legal.includes(i) ||
          (i === RESIGN && id === "chess" && !!legal.length))
      ) {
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
    const rolling = id === "snakes" || (id === "ludo" && i === -1);
    cue(
      rolling
        ? "dice"
        : next.winner
          ? resultTone(next.winner, perspective)
          : actionTone(id, next.message),
    );
    select(next.target >= 0 && id === "checkers" ? next.target : -1);
    hide(privateGame && !next.winner);

    if (next.winner || privateGame)
      scroll.current?.scrollTo({ y: 0, animated: motion });
  }
  useEffect(() => {
    lock.current = false;
    confirmResign(false);
    if (link && link.action !== null) feedback(t, link.action);
  }, [t]);
  useEffect(() => {
    if (!bot || paused || moving || revealing) return;
    const delay =
      id === "math" ? 1450 : id === "memory" ? 880 : t.roll ? 550 : 700;
    const timer = setTimeout(
      () => act(choose(g, t, Math.random, draft.difficulty)),
      delay,
    );
    return () => clearTimeout(timer);
  }, [t, paused, moving, revealing]);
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
  const lime = "#CBFF4C";
  const mono = ["reversi", "go", "gomoku"].includes(id);
  const shadeFor = (i: number) =>
    id === "chess"
      ? i
        ? "#1B2738"
        : "#FFF2D8"
      : mono
        ? i
          ? "#F6F4ED"
          : "#252739"
        : id === "four" && i === 1
          ? "#FFCF2F"
          : pieces[i];
  const symbolGame = id === "tic" || id === "ultimate";
  const name = (n: number) =>
    (symbolGame
      ? marks[n - 1] + " "
      : id === "chess"
        ? n === 1
          ? "White · "
          : "Black · "
        : "") + names[n - 1];
  const turnLabel =
    moving || revealing
      ? "UP NEXT"
      : bot
        ? "THINKING"
        : perspective === t.turn
          ? "YOUR TURN"
          : link
            ? "THEIR TURN"
            : "TO MOVE";
  const status =
    t.winner === -1
      ? "Draw"
      : t.winner
        ? name(t.winner) + " wins!"
        : name(t.turn) +
          (bot && !moving && !revealing ? " is thinking…" : " to play");
  useEffect(() => {
    if (t.winner) onResult?.(status);
  }, [t.winner]);
  const race = id === "snakes" || id === "ludo";
  function cards(bottom: boolean) {
    return (
      <View
        style={[
          s.row,
          {
            flexDirection: bottom ? "row-reverse" : "row",
            justifyContent: "flex-start",
          },
        ]}
      >
        {names.map((player, i) => {
          if (
            (id === "chess"
              ? i === (flipped ? 1 : 0)
              : names.length === 2
                ? i === 1
                : i >= 2) !== bottom
          )
            return null;
          const active = (t.winner || t.turn) === i + 1;
          const shade = shadeFor(i);
          const foreground = active ? paper : ink;
          const marked = active && !t.winner;
          const die = t.die?.seat === i + 1 && (
            <Die
              value={t.die.value}
              turn={t}
              motion={motion && t.message.startsWith("Rolled")}
            />
          );
          return (
            <View
              key={i}
              style={{
                flexBasis: names.length === 2 ? "64%" : "46%",
                flexGrow:
                  names.length === 2 || (names.length === 3 && bottom) ? 0 : 1,
                minWidth: "47%",
                borderRadius: 21,
                borderWidth: 2,
                borderColor: marked ? lime : active ? "#FFCA42" : "transparent",
                backgroundColor: active ? ink : "#ffffffbb",
                boxShadow: active ? "0 3px 0 #0B0B11" : "0 2px 3px #0001",
                marginTop: 6,
                padding: 8,
                flexDirection: "row",
                alignItems: "center",
                gap: 7,
              }}
            >
              {marked && (
                <View
                  pointerEvents="none"
                  style={{ position: "absolute", top: -14, left: 13 }}
                >
                  <Feedback motion={motion} kind="pop" key={turnLabel}>
                    <Text
                      accessibilityLabel={
                        player +
                        ", " +
                        turnLabel.toLowerCase() +
                        ", player " +
                        (i + 1)
                      }
                      style={{
                        overflow: "hidden",
                        color: ink,
                        backgroundColor: lime,
                        borderColor: ink,
                        borderWidth: 1.5,
                        borderRadius: 12,
                        paddingHorizontal: 9,
                        paddingVertical: 2,
                        fontSize: 11,
                        fontWeight: "900",
                        letterSpacing: 0.4,
                      }}
                    >
                      ▼ {turnLabel}
                    </Text>
                  </Feedback>
                </View>
              )}
              {names.length > 2 && t.die?.seat === i + 1 ? (
                die
              ) : (
                <Avatar
                  id={draft.characters?.[i] ?? i}
                  size={names.length > 2 && race ? 26 : 34}
                />
              )}
              <View style={{ flex: 1, paddingTop: 3 }}>
                <Text
                  style={{ fontWeight: "800", color: foreground, fontSize: 14 }}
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
                  <View
                    style={{
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: active ? paper : ink,
                    }}
                  >
                    <Marble color={shade} size={12} />
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      color: marked ? lime : foreground,
                      fontWeight: "800",
                    }}
                  >
                    {active && t.winner
                      ? "★ Winner"
                      : "P" +
                        (i + 1) +
                        (id === "chess"
                          ? i
                            ? " · Black"
                            : " · White"
                          : mono
                            ? i
                              ? " · White"
                              : " · Black"
                            : symbolGame
                              ? " · " + marks[i]
                              : "")}
                  </Text>
                </View>
                {t.chess && <Taken seat={i + 1} captured={t.chess.captured} />}
                {(id === "dots" || id === "reversi") && (
                  <Text
                    style={{
                      color: foreground,
                      fontWeight: "800",
                      fontSize: 12,
                    }}
                  >
                    {
                      t.b.filter(
                        (v, j) =>
                          v === i + 1 &&
                          (id === "reversi" ||
                            ((j % 9) % 2 && Math.floor(j / 9) % 2)),
                      ).length
                    }{" "}
                    {id === "dots" ? "boxes" : "discs"}
                  </Text>
                )}
                {(t.quiz || t.deck) && (
                  <Text
                    style={{
                      color: foreground,
                      fontSize: 12,
                      fontWeight: "800",
                    }}
                  >
                    {t.extra[i]} {t.quiz ? "pts" : "pairs"}
                  </Text>
                )}
                {race && (
                  <Text
                    style={{
                      color: foreground,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    {id === "snakes"
                      ? "Tile " + t.extra[i]
                      : t.extra.slice(i * 4, i * 4 + 4).filter((v) => v === 56)
                          .length + "/4 home"}
                  </Text>
                )}
              </View>
              {names.length === 2 && die}
            </View>
          );
        })}
      </View>
    );
  }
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
                ? id === "snakes"
                  ? "1 vs AI"
                  : (draft.difficulty ?? "Moderate") + " AI"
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
            <View
              style={{
                backgroundColor: palettes[id].rim,
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 11,
                gap: 4,
              }}
            >
              <View
                style={{ flexDirection: "row", gap: 10, alignItems: "center" }}
              >
                {!t.winner && (
                  <Feedback kind="pop" key={t.turn} motion={motion}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                        backgroundColor: lime,
                        borderRadius: 18,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                      }}
                    >
                      <Marble color={shadeFor(t.turn - 1)} size={16} />
                      <Text
                        style={{ fontSize: 14, color: ink, fontWeight: "900" }}
                      >
                        P{t.turn}
                      </Text>
                    </View>
                  </Feedback>
                )}
                <Text
                  accessibilityLiveRegion="polite"
                  accessibilityLabel={
                    t.winner
                      ? status
                      : turnLabel +
                        ", " +
                        names[t.turn - 1] +
                        ", player " +
                        t.turn
                  }
                  style={{
                    flex: 1,
                    color: paper,
                    fontSize: 18,
                    fontWeight: "900",
                  }}
                >
                  {status}
                </Text>
              </View>
              {!!t.message && (
                <Text style={{ color: paper, fontSize: 16 }}>{t.message}</Text>
              )}
              {t.chess && t.last === -1 && !t.winner && (
                <Text style={{ color: paper }}>
                  Tap a piece, then a marked square.
                </Text>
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
            {id === "sea" && (
              <Text style={s.label}>
                TARGETS ·{" "}
                {t.shots[board.state.turn - 1].filter((x) => x === 2).length}/17
                HITS
              </Text>
            )}
            {cards(false)}
            {id === "chess" ? (
              <ChessBoard
                key={t.winner ? "result" : "playing"}
                state={t}
                legal={legal}
                motion={motion}
                act={act}
                flipped={flipped}
                onSelect={() => cue("tap")}
              />
            ) : id === "memory" || id === "math" ? (
              <Brain
                {...board}
                state={miss && !revealing ? { ...t, open: [] } : t}
              />
            ) : "map" in g ? (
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
            {cards(true)}
            {t.chess && <ChessHistory moves={t.chess.notation} />}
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
              <>
                <Text style={s.label}>YOUR FLEET</Text>
                <Board {...board} defense />
              </>
            )}
            <View style={s.row}>
              {id === "chess" ? (
                resigning && legal.length ? (
                  <>
                    <Button
                      label="Keep playing"
                      press={() => confirmResign(false)}
                    />
                    <Button
                      primary
                      label="Confirm resignation"
                      press={() => act(RESIGN)}
                    />
                  </>
                ) : (
                  <>
                    <Button
                      label="Flip board"
                      press={() => {
                        flip((v) => !v);
                        cue("tap");
                      }}
                    />
                    {!!legal.length && (
                      <Button
                        label="Resign"
                        press={() => confirmResign(true)}
                      />
                    )}
                  </>
                )
              ) : (
                (g.w >= 8 || "map" in g) && (
                  <Button
                    label={zoom ? "Fit board" : "Zoom in"}
                    press={() => setZoom(!zoom)}
                  />
                )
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
