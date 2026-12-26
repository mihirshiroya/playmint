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
import { s, green, ink, paper } from "./theme";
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
        primary ? s.action : s.choice,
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
  id,
  draft,
  exit,
  motion,
  cue,
  sound,
  setSound,
}: { id: Id; draft: Draft; exit: () => void; motion: boolean } & Effects) {
  const g = games[id],
    names = buildRoster(draft).map((x) => x.name);
  if (names.length === 1) names.push("Side 2");
  const fresh = () => start(g, names.length);
  const [t, set] = useState(fresh);
  const [selected, select] = useState(-1);
  const [zoom, setZoom] = useState(false);
  const [paused, pause] = useState(false);
  const privateGame = id === "sea" && draft.mode !== "ai";
  const [hidden, hide] = useState(privateGame);
  const bot = t.turn === 2 && draft.mode === "ai" && !t.winner;
  const options = useMemo(() => (t.winner ? [] : g.moves(t)), [g, t]);
  const legal = bot || hidden || paused ? [] : options;
  const lock = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  function act(i: number) {
    if (lock.current || paused || hidden || t.winner) return;
    const next = move(g, t, i);
    if (t === next) return;
    lock.current = true;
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
    set(next);
    if (next.winner || privateGame)
      scroll.current?.scrollTo({ y: 0, animated: motion });
  }
  useEffect(() => {
    lock.current = false;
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
    state: id === "sea" && draft.mode === "ai" ? { ...t, turn: 1 } : t,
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
    <ScrollView ref={scroll} contentContainerStyle={s.body}>
      <View style={s.row}>
        <Text style={[s.text, { flex: 1, fontSize: 22 }]}>{g.title}</Text>
        <Button
          label={paused ? "Resume" : "Menu"}
          press={() => pause(!paused)}
        />
      </View>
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
              backgroundColor: ink,
              borderRadius: 20,
              padding: 16,
              gap: 6,
            }}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={{
                color: t.winner ? paper : pieces[t.turn - 1],
                fontSize: 21,
                fontWeight: "900",
              }}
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
                <Button
                  label="Rematch"
                  press={() => {
                    cue("review");
                    set(fresh());
                    select(-1);
                    hide(privateGame);
                  }}
                />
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
                    { backgroundColor: pieces[i], padding: 6, borderRadius: 9 },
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
          <Text style={{ color: green, fontSize: 16, lineHeight: 23 }}>
            {g.help}
          </Text>
          {!race && (
            <View style={s.row}>
              {names.map((_, i) => (
                <Text key={i} style={s.text}>
                  {id === "go" || id === "reversi" || id === "gomoku"
                    ? i
                      ? "White"
                      : "Black"
                    : marks[i]}{" "}
                  · {names[i]}
                </Text>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}
