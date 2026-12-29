import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from "react-native";
import { Ring, Wrestler } from "./SumoArt";
import type { ArcadeProps } from "./types";
import {
  bout,
  cancelInput,
  pad,
  RADIUS,
  RECOVERY,
  remotePad,
  restore,
  snapshot,
  STEP,
  step,
  TARGET,
  type Bout,
  type Side,
} from "./sumoPhysics";

const ink = "#241924",
  sand = "#F3BB60",
  colors = ["#46F69A", "#FF6757"];
const sides = [0, 1] as const;
const interval = 1000 / 18;
type Touch = { id: number; x: number; y: number };

function renderState(g: Bout) {
  return {
    ...g,
    actors: g.actors.map((a) => ({ ...a })),
    pads: g.pads.map((p) => ({ ...p })),
    score: g.score.slice(),
    impact: { ...g.impact },
  };
}

function PadFace({
  name,
  side,
  input,
  actor,
  diameter,
}: {
  name: string;
  side: Side;
  input: Bout["pads"][0];
  actor: Bout["actors"][0];
  diameter: number;
}) {
  const color = colors[side],
    ready = !actor.cooldown;
  const width = actor.cooldown ? 1 - actor.cooldown / RECOVERY : actor.power;
  return (
    <View
      pointerEvents="none"
      style={[styles.pad, { borderColor: input.down ? color : "#4D3740" }]}
    >
      <Text style={[styles.padName, { color }]} numberOfLines={1}>
        P{side + 1} · {name}
      </Text>
      <View
        style={{
          width: diameter,
          height: diameter,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: diameter,
          borderWidth: 1,
          borderColor: "#FFFFFF45",
          backgroundColor: "#130F1B",
        }}
      >
        <View
          style={{
            position: "absolute",
            width: "100%",
            height: 1,
            backgroundColor: "#FFFFFF25",
          }}
        />
        <View
          style={{
            position: "absolute",
            height: "100%",
            width: 1,
            backgroundColor: "#FFFFFF25",
          }}
        />
        <View
          style={{
            width: diameter * 0.58,
            height: diameter * 0.58,
            borderRadius: diameter,
            backgroundColor: color,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 2,
            borderColor: "#FFFFFF55",
            boxShadow: "0 3px 0 #0007",
            transform: [
              { translateX: input.down ? input.x * diameter * 0.28 : 0 },
              { translateY: input.down ? input.y * diameter * 0.28 : 0 },
            ],
          }}
        >
          <Text
            style={{
              transform: [
                {
                  rotate:
                    (input.down && (input.x || input.y)
                      ? Math.atan2(input.y, input.x)
                      : actor.angle) + "rad",
                },
              ],
              fontSize: diameter * 0.32,
              fontWeight: "900",
              color: ink,
            }}
          >
            →
          </Text>
        </View>
      </View>
      <View style={styles.track}>
        <View
          style={{
            height: "100%",
            width: `${Math.min(100, Math.max(0, width * 100))}%`,
            backgroundColor: ready ? color : "#FFFFFF7F",
          }}
        />
      </View>
      <Text style={styles.power}>
        {!ready
          ? "RECOVER"
          : actor.power >= 1
            ? "RELEASE!"
            : input.down
              ? "CHARGING"
              : "DRAG / TAP"}
      </Text>
    </View>
  );
}

export function Sumo(props: ArcadeProps) {
  const { names, net, mode, paused, motion } = props;
  const guest = net?.seat === 2;
  const dual = mode === "local2" && !net;
  const [layout, setLayout] = useState({ height: 640, width: 360 });
  const [started, setStarted] = useState(false);
  const [game] = useState(bout);
  const [frame, draw] = useState(() => renderState(game));
  const latest = useRef(props);
  const touches = useRef<[Touch | null, Touch | null]>([null, null]);
  const target = useRef<Bout | null>(null);
  const finished = useRef(false);
  useEffect(() => {
    latest.current = props;
  });
  function stopControls() {
    cancelInput(game);
    touches.current = [null, null];
  }
  function sendInput() {
    const p = game.pads[1];
    net?.send({ pad: [p.x, p.y, p.down, p.release] });
    p.release = false;
  }
  useEffect(() => {
    if (!net) return;
    return net.subscribe((message) => {
      if (!guest) {
        if (started && !latest.current.paused) remotePad(game, message.pad);
        return;
      }
      const state = restore(message.sumo);
      if (!state) return;
      setStarted(true);
      target.current = state;
      if (message.gong === true) latest.current.cue("gong");
      else if (message.slam === true) latest.current.cue("slam");
      else if (message.rush === true) latest.current.cue("rush");
    });
  }, [net, guest, game, started]);

  useEffect(() => {
    if (paused || !started || finished.current) return;
    let handle = 0,
      last = 0,
      published = 0,
      remainder = 0;
    const sounds: Record<string, boolean> = {};
    const tone: ArcadeProps["cue"] = (sound) => {
      latest.current.cue(sound);
      sounds[sound] = true;
    };
    const update = (time: number) => {
      const elapsed = last ? Math.min((time - last) / 1000, 0.08) : 0;
      last = time;
      if (guest) {
        const goal = target.current;
        if (goal) {
          const actors = game.actors;
          const smooth = game.phase === goal.phase;
          Object.assign(game, goal, { pads: game.pads });
          game.actors = goal.actors.map((a, i) => {
            const start = actors[i];
            const blend = smooth ? 1 - Math.exp(-elapsed * 45) : 1;
            return {
              ...a,
              x: start.x + (a.x - start.x) * blend,
              y: start.y + (a.y - start.y) * blend,
              angle: start.angle + (a.angle - start.angle) * blend,
            };
          }) as Bout["actors"];
        }
        if (game.pads[1].down && time - published >= interval) {
          sendInput();
          published = time;
        }
      } else {
        remainder += elapsed;
        while (remainder >= STEP) {
          step(
            game,
            tone,
            mode === "local2" ? undefined : latest.current.difficulty,
          );
          remainder -= STEP;
        }
        if (net && (time - published >= interval || game.phase === "over")) {
          net.send({ sumo: snapshot(game), ...sounds });
          for (const k of Object.keys(sounds)) delete sounds[k];
          published = time;
        }
      }
      if (game.phase === "out" && touches.current.some(Boolean)) stopControls();
      draw(renderState(game));
      if (game.phase === "over") {
        finished.current = true;
        latest.current.finish(
          game.score[0] === TARGET ? 1 : 2,
          game.score.join(" – "),
        );
        return;
      }
      handle = requestAnimationFrame(update);
    };
    handle = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(handle);
      stopControls();
    };
  }, [game, mode, paused, started, net, guest]);

  const compact = layout.height < 520;
  const diameter = Math.max(42, Math.min(76, layout.height * 0.117));
  const size = Math.max(
    90,
    Math.min(
      layout.width,
      layout.height - diameter - (compact ? 183 : 208),
      620,
    ),
  );
  const radius = size * 0.44;
  const sprite = (radius * RADIUS) / 0.34;
  const ready = frame.phase === "ready",
    out = frame.phase === "out" || frame.phase === "over";
  const winning = frame.point;
  const status = !started
    ? "FIRST TO 3"
    : out
      ? winning === null
        ? "DOUBLE OUT · REPLAY"
        : names[winning] + " wins the round"
      : ready
        ? "READY · " + Math.ceil(frame.clock)
        : frame.limit < 1
          ? "OVERTIME · STAY INSIDE"
          : frame.clock < 0.68
            ? "FIGHT!"
            : "ROUND " + (1 + frame.score[0] + frame.score[1]);
  const padWidth = Math.min(540, layout.width - 24);

  function touch(
    e: GestureResponderEvent,
    action: "press" | "move" | "release",
  ) {
    if (paused || game.phase === "out" || game.phase === "over") return;
    for (const event of e.nativeEvent.changedTouches) {
      const { identifier: id, pageX: x, pageY: y } = event;
      if (action === "press") {
        const side = dual
          ? event.locationX < padWidth / 2
            ? 0
            : 1
          : guest
            ? 1
            : 0;
        if (touches.current[side] || touches.current.some((t) => t?.id === id))
          continue;
        touches.current[side] = { id, x, y };
        game.pads[side] = { ...pad(), down: true };
        if (guest) sendInput();
      } else {
        const side = touches.current[0]?.id === id ? 0 : 1;
        const held = touches.current[side];
        if (!held || held.id !== id) continue;
        const input = game.pads[side];
        if (action === "move") {
          const dx = x - held.x,
            dy = y - held.y,
            dist = Math.hypot(dx, dy);
          const scale = Math.max(dist, diameter * 0.48);
          input.x = dist < 4 ? 0 : dx / scale;
          input.y = dist < 4 ? 0 : dy / scale;
        } else {
          touches.current[side] = null;
          input.down = false;
          input.release = game.phase === "fight";
          if (guest) sendInput();
        }
      }
    }
  }
  const impact = frame.impact;
  // Pull back on ring-outs to keep the loser in the shot.
  const pullBack = out
    ? motion
      ? Math.min(1, Math.max(0, (1.55 - frame.clock) * 6))
      : 1
    : 0;
  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) setLayout({ width, height });
      }}
    >
      <View style={[styles.scores, { width: padWidth }]}>
        {sides.map((i) => (
          <View
            key={i}
            style={[styles.side, { flexDirection: i ? "row-reverse" : "row" }]}
          >
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 8,
                backgroundColor: colors[i],
              }}
            />
            <View
              style={{
                flex: 1,
                alignItems: i ? "flex-end" : "flex-start",
                gap: 4,
              }}
            >
              <Text style={styles.name} numberOfLines={1}>
                {names[i]}
              </Text>
              <View
                style={{ flexDirection: i ? "row-reverse" : "row", gap: 4 }}
              >
                {[1, 2, 3].map((n) => (
                  <View
                    key={n}
                    style={{
                      height: 5,
                      width: 14,
                      borderRadius: 4,
                      backgroundColor:
                        frame.score[i] >= n ? colors[i] : "#ffffff40",
                    }}
                  />
                ))}
              </View>
            </View>
          </View>
        ))}
        <Text style={styles.score}>{frame.score.join(" : ")}</Text>
      </View>
      <Text
        numberOfLines={1}
        accessibilityLiveRegion="polite"
        style={[styles.status, { color: out ? "#781A31" : ink }]}
      >
        {status}
      </Text>
      <View
        style={{
          width: size,
          height: size,
          transform: [{ scale: 1 - 0.26 * pullBack }],
        }}
      >
        <Ring size={size} />
        {frame.limit < 1 && (
          <View
            style={{
              position: "absolute",
              alignSelf: "center",
              width: radius * frame.limit * 2,
              height: radius * frame.limit * 2,
              top: size / 2 - radius * frame.limit,
              borderRadius: size / 2,
              borderColor: "#FF463E",
              borderWidth: 3,
              backgroundColor: "#FFFFFF24",
            }}
          />
        )}
        {sides.map((i) => {
          const a = frame.actors[i],
            lost = out && winning !== i;
          const distance = Math.hypot(a.x, a.y);
          const framing = lost && distance > 1.21 ? 1.21 / distance : 1;
          const pose =
            lost || a.dazed
              ? "dizzy"
              : out
                ? "win"
                : a.dash || a.power > 0.2
                  ? "push"
                  : "idle";
          const stride =
            motion && !out
              ? Math.sin(frame.clock * 23) *
                Math.min(0.045, Math.hypot(a.vx, a.vy) * 0.048)
              : 0;
          const lean = motion && a.dash ? 0.11 : 0;
          return (
            <View
              key={i}
              style={{
                position: "absolute",
                width: sprite,
                height: sprite,
                left: (size - sprite) / 2,
                top: (size - sprite) / 2,
                transform: [
                  { translateX: a.x * radius * framing },
                  { translateY: a.y * radius * framing },
                  { rotate: `${a.angle + stride}rad` },
                  { scaleX: 1 + lean },
                  { scaleY: 1 - lean },
                ],
              }}
            >
              <Wrestler color={colors[i]} size={sprite} pose={pose} />
            </View>
          );
        })}
        {motion && impact.time > 0 && (
          <View
            pointerEvents="none"
            style={{
              width: sprite,
              height: sprite,
              position: "absolute",
              top: (size - sprite) / 2 + impact.y * radius,
              left: (size - sprite) / 2 + impact.x * radius,
              opacity: impact.time / 0.22,
              borderColor: "#FFF7BD",
              borderRadius: sprite,
              borderWidth: 4,
              transform: [{ scale: 1.6 - impact.time * 6 }],
            }}
          />
        )}
      </View>
      <Text style={styles.tip} numberOfLines={2}>
        {started
          ? "Drag to steer · Hold and release to dash"
          : "Push your rival outside the ring."}
      </Text>
      {!started ? (
        <Pressable
          disabled={guest}
          accessibilityRole="button"
          onPress={() => {
            props.cue("tap");
            setStarted(true);
          }}
          style={({ pressed }) => [
            styles.start,
            { width: padWidth, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={styles.startLabel}>
            {guest ? "Waiting for host…" : "Start bout"}
          </Text>
        </Pressable>
      ) : (
        <View
          testID="sumo-pads"
          style={{ width: padWidth, flexDirection: "row", gap: 10 }}
          onTouchStart={(e) => touch(e, "press")}
          onTouchMove={(e) => touch(e, "move")}
          onTouchEnd={(e) => touch(e, "release")}
          onTouchCancel={() => {
            stopControls();
            if (guest) sendInput();
          }}
        >
          {sides.map((i) =>
            dual || i === (guest ? 1 : 0) ? (
              <PadFace
                key={i}
                name={names[i]}
                side={i}
                input={frame.pads[i]}
                actor={frame.actors[i]}
                diameter={diameter}
              />
            ) : null,
          )}
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: sand,
    alignItems: "center",
    justifyContent: "space-evenly",
    overflow: "hidden",
  },
  scores: {
    height: 52,
    borderRadius: 22,
    backgroundColor: ink,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    justifyContent: "space-between",
    boxShadow: "0 3px 0 #934A23",
  },
  name: { color: "white", fontWeight: "800", fontSize: 14 },
  side: { width: "35%", alignItems: "center", gap: 7 },
  score: {
    position: "absolute",
    alignSelf: "center",
    left: "37%",
    width: "26%",
    fontWeight: "900",
    textAlign: "center",
    color: "#FFDD75",
    fontSize: 24,
  },
  status: {
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 1,
    textAlign: "center",
    paddingHorizontal: 12,
  },
  tip: {
    fontWeight: "700",
    fontSize: 13,
    color: ink,
    textAlign: "center",
    paddingHorizontal: 6,
  },
  start: {
    height: 58,
    backgroundColor: ink,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 0 #934A23",
  },
  startLabel: { color: "#CBFF4C", fontWeight: "900", fontSize: 18 },
  pad: {
    flex: 1,
    alignItems: "center",
    backgroundColor: ink,
    borderWidth: 2,
    borderRadius: 26,
    paddingVertical: 6,
    gap: 4,
  },
  padName: { fontWeight: "900", fontSize: 13, paddingHorizontal: 6 },
  track: {
    width: "65%",
    maxWidth: 140,
    height: 5,
    borderRadius: 6,
    backgroundColor: "#FFF3",
    overflow: "hidden",
  },
  power: { fontSize: 10, fontWeight: "800", letterSpacing: 1, color: "white" },
});
