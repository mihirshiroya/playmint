import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useState } from "react";

export function useEffects() {
  const dice = useAudioPlayer(require("../../assets/dice.wav"));
  const win = useAudioPlayer(require("../../assets/win.wav"));
  const capture = useAudioPlayer(require("../../assets/capture.wav"));
  const tap = useAudioPlayer(require("../../assets/tap.wav"));
  const review = useAudioPlayer(require("../../assets/review.wav"));
  const edit = useAudioPlayer(require("../../assets/edit.wav"));
  const [sound, setSound] = useState(true);
  function cue(kind: "dice" | "win" | "capture" | "tap" | "review" | "edit") {
    const player = { tap, review, edit, dice, win, capture }[kind];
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
