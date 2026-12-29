import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import type { ArcadeSound } from "./types";
import type { ArcadeId } from "./catalog";
import type { useEffects } from "../ui/effects";

// Mount only the current game's sounds. Separate voices let a throw or a dash
// finish while the contact sound starts.
export function useArcadeAudio(
  id: ArcadeId,
  { sound, cue }: ReturnType<typeof useEffects>,
) {
  const sumo = id === "sumo";
  const wind = useAudioPlayer(
    sumo ? require("../../assets/rush.wav") : require("../../assets/throw.wav"),
  );
  const contact = useAudioPlayer(
    sumo ? require("../../assets/slam.wav") : require("../../assets/wood.wav"),
  );
  const metal = useAudioPlayer(
    sumo ? require("../../assets/gong.wav") : require("../../assets/clang.wav"),
  );
  const fruit = useAudioPlayer(sumo ? null : require("../../assets/slice.wav"));
  return (kind: ArcadeSound) => {
    if (
      kind === "tap" ||
      kind === "miss" ||
      kind === "reward" ||
      kind === "turn"
    )
      return cue(kind);
    const player = {
      throw: wind,
      rush: wind,
      wood: contact,
      slam: contact,
      clang: metal,
      gong: metal,
      slice: fruit,
    }[kind];
    if (sound && player.isLoaded)
      void player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
    if (kind === "slam" || kind === "clang")
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(
        () => {},
      );
    else if (kind === "wood" || kind === "slice")
      void Haptics.selectionAsync().catch(() => {});
  };
}
