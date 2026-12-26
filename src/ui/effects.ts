import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { useState } from "react";

export function useEffects() {
  const tap = useAudioPlayer(require("../../assets/tap.wav"));
  const review = useAudioPlayer(require("../../assets/review.wav"));
  const edit = useAudioPlayer(require("../../assets/edit.wav"));
  const [sound, setSound] = useState(true);
  function cue(kind: "tap" | "review" | "edit") {
    const player = { tap, review, edit }[kind];
    if (sound && player.isLoaded)
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
    void (
      kind === "review"
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.selectionAsync()
    ).catch(() => {});
  }
  return { cue, sound, setSound };
}
