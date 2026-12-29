import { Fragment, memo, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Apple, Backdrop, Knife, Log } from "./BladeArt";
import {
  botDelay,
  flightMs,
  impact,
  nextTurn,
  outcome,
  rotation,
  target,
  type Target,
} from "./bladePhysics";
import type { ArcadeProps } from "./types";

type Event = "clang" | "wood" | "slice";
type Phase = "play" | "pass" | "clear" | "clash";
type Scene = { board: Target; phase: Phase; hit?: Event };
const isBot = (b: Target, p: ArcadeProps) => p.mode === "ai" && b.seat === 2;
const remote = (b: Target, p: ArcadeProps) => !!p.net && p.net.seat !== b.seat;
const gold = "#FFDC67";
const sea = "#B5F5EA";

const radial = (degrees: number, r: number) => {
  const a = (degrees * Math.PI) / 180;
  return {
    left: -r * Math.sin(a),
    top: r * Math.cos(a),
    transform: [{ rotate: degrees + "deg" }],
  };
};

// The entire target is one rotating layer. Only committed hits replace its children.
const Wheel = memo(function Wheel({ r, b }: { r: number; b: Target }) {
  return (
    <>
      {b.blades.map((angle, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            ...radial(angle, r * 1.17),
            marginLeft: -0.13 * r,
            marginTop: -0.4 * r,
          }}
        >
          <Knife height={r * 0.8} stuck />
        </View>
      ))}
      {b.apples.map((angle) => (
        <View
          key={"a" + angle}
          style={{
            position: "absolute",
            ...radial(angle, r * 1.1),
            marginLeft: -r * 0.185,
            marginTop: -r * 0.185,
          }}
        >
          <Apple size={r * 0.37} />
        </View>
      ))}
      <View style={{ position: "absolute", left: -r, top: -r }}>
        <Log size={r * 2} />
      </View>
    </>
  );
});

function Burst({
  r,
  t,
  hit,
  motion,
}: {
  r: number;
  t: Animated.Value;
  hit: Event;
  motion: boolean;
}) {
  const fade = t.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [1, 1, 0],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: "absolute", top: r, left: 0, opacity: fade }}
    >
      {motion &&
        Array.from({ length: 8 }, (_, i) => {
          const dx = (i % 2 ? -1 : 1) * (0.35 + 0.14 * i) * r;
          const fruit = hit === "slice" && i < 2;
          const size = fruit ? r * 0.32 : 6;
          return (
            <Animated.View
              key={i}
              style={{
                position: "absolute",
                left: -size / 2,
                top: 0,
                transform: [
                  {
                    translateX: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, dx * (fruit ? 2 : 1)],
                    }),
                  },
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 0.38, 1],
                      outputRange: [
                        0,
                        -r * (0.12 + (i % 4) * 0.09),
                        r * (0.55 + (i % 3) * 0.14),
                      ],
                    }),
                  },
                  {
                    rotate: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0deg", (i % 2 ? "-" : "") + "200deg"],
                    }),
                  },
                ],
              }}
            >
              {fruit ? (
                <Apple size={size} half />
              ) : (
                <View
                  style={{
                    height: i % 2 ? 9 : 5,
                    width: 4,
                    borderRadius: 2,
                    backgroundColor:
                      i % 3 ? gold : hit === "slice" ? "#FA4535" : "#FFFBE7",
                  }}
                />
              )}
            </Animated.View>
          );
        })}
      <Text
        style={{
          position: "absolute",
          left: 18,
          top: 8,
          color: gold,
          fontSize: 24,
          fontWeight: "900",
          textShadowRadius: 5,
          textShadowColor: "#122331",
        }}
      >
        {hit === "slice" ? "+3" : hit === "wood" ? "+1" : ""}
      </Text>
    </Animated.View>
  );
}

const shotId = (b: Pick<Target, "stage" | "seat" | "left">) =>
  [b.stage, b.seat, b.left].join(".");
export function Blade(props: ArcadeProps) {
  const { names, paused, net, mode, motion } = props;
  const solo = mode === "solo";
  const [scene, draw] = useState<Scene>(() => ({
    board: target(),
    phase: "play",
  }));
  const [size, resize] = useState({ w: 0, h: 0 });
  const [anim] = useState(() => ({
    spin: new Animated.Value(0),
    flight: new Animated.Value(0),
    burst: new Animated.Value(1),
  }));
  const runtime = useRef({
    scene,
    ms: 0,
    launched: -1,
    botAt: 0,
    lastImpact: -1,
    done: false,
    inbox: new Map<string, number>(),
  }).current;
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  }, [props]);

  // Transmit only the launch timestamp. Both devices independently resolve the
  // hit at the same simulated angle, even if packets arrive between frames.
  useEffect(
    () =>
      net?.subscribe(({ stage, seat, left, ms }) => {
        if (
          seat !== 3 - net.seat ||
          typeof stage !== "number" ||
          !Number.isInteger(stage) ||
          stage < 1 ||
          stage > 3 ||
          typeof left !== "number" ||
          !Number.isInteger(left) ||
          left < 1 ||
          left > target(stage).left ||
          typeof ms !== "number" ||
          !Number.isFinite(ms) ||
          ms < 0 ||
          ms > 86400000
        )
          return;
        const key = shotId({ stage, seat: seat as 1 | 2, left });
        if (!runtime.inbox.has(key)) runtime.inbox.set(key, ms);
      }),
    [net, runtime],
  );

  function show(next: Scene) {
    runtime.scene = next;
    draw(next);
  }
  function launch(ms: number) {
    const b = runtime.scene.board,
      p = live.current;
    runtime.ms = ms;
    runtime.launched = ms;
    if (p.net && p.net.seat === b.seat)
      p.net.send({ stage: b.stage, seat: b.seat, left: b.left, ms });
    p.cue("throw");
  }
  function tap() {
    const { board, phase } = runtime.scene;
    if (
      props.paused ||
      runtime.done ||
      runtime.launched >= 0 ||
      isBot(board, props) ||
      remote(board, props)
    )
      return;
    if (phase === "pass") {
      show({ board, phase: "play" });
      props.cue("tap");
    } else if (phase === "play" && size.w > 0) launch(runtime.ms);
  }
  const ready = size.w > 0 && size.h > 0;
  useEffect(() => {
    if (paused || !ready) return;
    let frame: number, prev: number | undefined;
    function tick(now: number) {
      const dt = prev === undefined ? 0 : Math.min(75, Math.max(0, now - prev));
      prev = now;
      const p = live.current,
        s = runtime.scene,
        b = s.board;
      if (runtime.done) return;
      frame = requestAnimationFrame(tick);
      if (s.phase === "pass") return;
      runtime.ms += dt;
      const ended = s.phase !== "play";
      if (ended && runtime.ms - runtime.lastImpact > 960) {
        const next = nextTurn(b, solo);
        if (!next) {
          runtime.done = true;
          cancelAnimationFrame(frame);
          p.finish(
            outcome(b, solo),
            solo
              ? "Stage " + b.stage + " · " + b.scores[0] + " points"
              : b.scores.join(" – ") + " · 3 rounds",
          );
          return;
        }
        runtime.ms = 0;
        runtime.lastImpact = -1;
        runtime.botAt = isBot(next, p) ? botDelay(next, 0, p.difficulty) : 0;
        anim.flight.setValue(0);
        anim.spin.setValue(0);
        anim.burst.setValue(1);
        show({
          board: next,
          phase: p.mode === "local2" && !p.net ? "pass" : "play",
        });
        p.cue("turn");
        return;
      }
      if (!ended && runtime.launched < 0) {
        if (remote(b, p)) {
          const key = shotId(b),
            ms = runtime.inbox.get(key);
          if (ms !== undefined) {
            runtime.inbox.delete(key);
            if (ms >= runtime.lastImpact) launch(ms);
          }
        } else if (isBot(b, p) && runtime.ms >= runtime.botAt) {
          launch(runtime.ms);
        }
      }
      if (runtime.launched >= 0) {
        const since = runtime.ms - runtime.launched;
        if (since >= flightMs) {
          const at = runtime.launched + flightMs;
          const { kind, board } = impact(b, at);
          runtime.lastImpact = at;
          runtime.launched = -1;
          const phase =
            kind === "clang" ? "clash" : !board.left ? "clear" : "play";
          show({ phase, hit: kind, board });
          anim.flight.setValue(kind === "clang" ? 1 : 0);
          p.cue(kind);
          if (phase === "play" && isBot(b, p))
            runtime.botAt = at + botDelay(board, at, p.difficulty);
        } else anim.flight.setValue(since / flightMs);
      }
      if (!ended)
        anim.spin.setValue(
          rotation(
            b.stage,
            runtime.scene.phase === "play" ? runtime.ms : runtime.lastImpact,
          ) % 360,
        );
      const age = runtime.ms - runtime.lastImpact;
      if (runtime.lastImpact >= 0 && age - dt < 480)
        anim.burst.setValue(Math.min(1, age / 480));
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, ready, solo, anim, runtime]);

  const { board: b, phase, hit } = scene;
  const bot = isBot(b, props),
    other = remote(b, props),
    clash = phase === "clash",
    clear = phase === "clear",
    pass = phase === "pass";
  const r = Math.min(size.w / 3.34, size.h / 4.33);
  const caption = pass
    ? "Tap when ready"
    : clash
      ? "Blades collided"
      : clear
        ? "Target cleared"
        : bot
          ? "Computer throwing"
          : other
            ? "Opponent throwing"
            : "Tap to throw";
  const label = pass
    ? "Pass to " + names[b.seat - 1]
    : clash
      ? "CLASH!"
      : clear
        ? "CLEAR!"
        : "";
  const capacity = target(b.stage).left;
  const t = anim.burst;
  const disabled = paused || bot || other || clash || clear;
  return (
    <View style={styles.arena}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Backdrop />
      </View>
      <Pressable
        accessibilityHint="Land the blade on wood, avoid other handles and slice apples for a bonus."
        accessibilityValue={{
          text:
            (solo ? "Stage " : "Round ") +
            b.stage +
            ", " +
            b.left +
            " knives left. " +
            caption,
        }}
        style={{ flex: 1 }}
        accessibilityRole="button"
        accessibilityLabel={pass ? "Ready to throw" : "Throw knife"}
        onPressIn={tap}
        onAccessibilityTap={tap}
        disabled={disabled}
      >
        <View style={styles.hud}>
          {solo ? (
            <View style={styles.score}>
              <Text style={styles.meta}>POINTS</Text>
              <Text style={styles.figure}>{b.scores[0]}</Text>
            </View>
          ) : null}
          {[1, 2].map((n, i) => (
            <Fragment key={n}>
              {!solo && (
                <View style={[styles.score, b.seat === n && styles.selected]}>
                  <Text
                    numberOfLines={1}
                    style={[styles.meta, b.seat === n && { color: "#063940" }]}
                  >
                    {b.seat === n ? "▶ " : ""}P{n} · {names[i]}
                  </Text>
                  <Text
                    style={[
                      styles.figure,
                      b.seat === n && { color: "#063940" },
                    ]}
                  >
                    {b.scores[i]}
                  </Text>
                </View>
              )}
              {i === 0 && (
                <View style={styles.stage}>
                  <Text style={[styles.meta, { color: gold }]}>
                    {solo ? "STAGE" : "ROUND"}
                  </Text>
                  <Text style={styles.figure}>
                    {b.stage} / {solo ? 5 : 3}
                  </Text>
                </View>
              )}
            </Fragment>
          ))}
          {solo && (
            <View
              style={[
                styles.score,
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  justifyContent: "center",
                },
              ]}
            >
              <Apple size={28} />
              <Text style={[styles.figure, { fontSize: 18 }]}>+2</Text>
            </View>
          )}
        </View>
        <View
          testID="blade-arena"
          pointerEvents="none"
          style={{ flex: 1 }}
          onLayout={(e) => {
            const { width: w, height: h } = e.nativeEvent.layout;
            resize({ w, h });
          }}
        >
          {ready && (
            <View
              style={{
                position: "absolute",
                left: size.w / 2,
                top: (size.h - r * 4.26) / 2 + r * 1.64,
              }}
            >
              <View
                style={{
                  position: "absolute",
                  left: -r,
                  top: -r * 0.86,
                  width: 2 * r,
                  height: 2 * r,
                  borderRadius: r,
                  backgroundColor: "#031C2B70",
                  boxShadow: "0 5px 12px #00242A88",
                }}
              />
              <Animated.View
                style={{
                  position: "absolute",
                  width: r * 3.24,
                  height: r * 3.24,
                  left: -r * 1.62,
                  top: -r * 1.62,
                  transform: [
                    {
                      translateY: motion
                        ? t.interpolate({
                            inputRange: [0, 0.15, 0.5, 1],
                            outputRange: [-6, 2, 0, 0],
                          })
                        : 0,
                    },
                    {
                      rotate: anim.spin.interpolate({
                        inputRange: [-360, 360],
                        outputRange: ["-360deg", "360deg"],
                      }),
                    },
                  ],
                }}
              >
                <View
                  style={{
                    position: "absolute",
                    top: r * 1.62,
                    left: r * 1.62,
                  }}
                >
                  <Wheel r={r} b={b} />
                </View>
              </Animated.View>
              {!clear && !pass && (
                <Animated.View
                  style={{
                    position: "absolute",
                    left: -r * 0.13,
                    top: r * 1.79,
                    opacity: clash
                      ? t.interpolate({
                          inputRange: [0, 0.6, 1],
                          outputRange: [1, 1, 0],
                        })
                      : 1,
                    transform: [
                      {
                        translateY: clash
                          ? t.interpolate({
                              inputRange: [0, 1],
                              outputRange: [-r * 0.62, r * 0.1],
                            })
                          : anim.flight.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, -r * 1.02],
                            }),
                      },
                      {
                        translateX:
                          clash && motion
                            ? t.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, r * 0.8],
                              })
                            : 0,
                      },
                      {
                        rotate:
                          clash && motion
                            ? t.interpolate({
                                inputRange: [0, 1],
                                outputRange: ["0deg", "185deg"],
                              })
                            : "0deg",
                      },
                    ],
                  }}
                >
                  {motion && !clash && (
                    <Animated.View
                      style={{
                        position: "absolute",
                        top: r * 0.7,
                        width: r * 0.26,
                        opacity: anim.flight.interpolate({
                          inputRange: [0, 0.3, 1],
                          outputRange: [0, 0.7, 0.15],
                        }),
                      }}
                    >
                      {[0, 1, 2].map((i) => (
                        <View
                          key={i}
                          style={{
                            position: "absolute",
                            left: r * (0.05 + 0.08 * i),
                            width: 2,
                            height: r * (i === 1 ? 0.54 : 0.34),
                            backgroundColor: sea,
                            borderRadius: 2,
                          }}
                        />
                      ))}
                    </Animated.View>
                  )}
                  <Knife height={r * 0.8} />
                </Animated.View>
              )}
              {hit && <Burst hit={hit} r={r} motion={motion} t={t} />}
              {label !== "" && (
                <View
                  style={{
                    position: "absolute",
                    width: size.w - 32,
                    left: -size.w / 2 + 16,
                    alignItems: "center",
                    top: -26,
                  }}
                >
                  <Text
                    style={[
                      styles.flash,
                      clash && { backgroundColor: "#FF785E" },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
        <View style={styles.footer}>
          <View style={{ flexDirection: "row", gap: 5, alignItems: "center" }}>
            {Array.from({ length: capacity }, (_, i) => (
              <View
                key={i}
                style={{
                  height: 7,
                  borderRadius: 4,
                  width: 16,
                  backgroundColor: i < b.left ? gold : "#346269",
                }}
              />
            ))}
            <Text style={styles.meta}> {b.left} LEFT</Text>
          </View>
          <Text style={[styles.prompt, disabled && { color: sea }]}>
            {caption}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  arena: { flex: 1, backgroundColor: "#063940", overflow: "hidden" },
  hud: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  score: {
    flex: 1,
    borderRadius: 17,
    paddingHorizontal: 9,
    paddingVertical: 6,
    backgroundColor: "#00272FC0",
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { backgroundColor: gold },
  meta: { fontWeight: "900", fontSize: 11, letterSpacing: 0.7, color: sea },
  figure: {
    fontWeight: "900",
    fontSize: 23,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  stage: {
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: { alignItems: "center", paddingTop: 5, paddingBottom: 14, gap: 6 },
  prompt: { fontSize: 21, color: "white", fontWeight: "900" },
  flash: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "900",
    color: "#032C38",
    backgroundColor: gold,
    paddingHorizontal: 19,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "#032C38",
  },
});
