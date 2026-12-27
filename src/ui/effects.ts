import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useState } from "react";

export function useEffects() {
  const reward = useAudioPlayer(require("../../assets/reward.wav"));
  const miss = useAudioPlayer(require("../../assets/miss.wav"));
  const link = useAudioPlayer(require("../../assets/link.wav"));
  const draw = useAudioPlayer(require("../../assets/draw.wav"));
  const finish = useAudioPlayer(require("../../assets/finish.wav"));
  const stone = useAudioPlayer(require("../../assets/stone.wav"));
  const drop = useAudioPlayer(require("../../assets/drop.wav"));
  const flip = useAudioPlayer(require("../../assets/flip.wav"));
  const water = useAudioPlayer(require("../../assets/water.wav"));
  const glide = useAudioPlayer(require("../../assets/glide.wav"));
  const hop = useAudioPlayer(require("../../assets/hop.wav"));
  const slide = useAudioPlayer(require("../../assets/slide.wav"));
  const climb = useAudioPlayer(require("../../assets/climb.wav"));
  const turn = useAudioPlayer(require("../../assets/turn.wav"));
  const dice = useAudioPlayer(require("../../assets/dice.wav"));
  const win = useAudioPlayer(require("../../assets/win.wav"));
  const capture = useAudioPlayer(require("../../assets/capture.wav"));
  const tap = useAudioPlayer(require("../../assets/tap.wav"));
  const review = useAudioPlayer(require("../../assets/review.wav"));
  const edit = useAudioPlayer(require("../../assets/edit.wav"));
  const [sound, setSound] = useState(true);
  function cue(
    kind:
      | "reward"
      | "miss"
      | "link"
      | "draw"
      | "finish"
      | "stone"
      | "drop"
      | "flip"
      | "water"
      | "glide"
      | "hop"
      | "slide"
      | "climb"
      | "turn"
      | "dice"
      | "win"
      | "capture"
      | "tap"
      | "review"
      | "edit",
  ) {
    const player = {
      tap,
      review,
      edit,
      dice,
      win,
      capture,
      reward,
      miss,
      link,
      draw,
      finish,
      stone,
      drop,
      flip,
      water,
      glide,
      hop,
      slide,
      climb,
      turn,
    }[kind];
    if (sound && player.isLoaded)
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
    void (
      kind === "review" || kind === "win"
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.selectionAsync()
    ).catch(() => {});
  }
  return { cue, sound, setSound };
}
