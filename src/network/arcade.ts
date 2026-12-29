import type { ArcadeNet } from "../arcade/types.ts";
import type { ArcadeId } from "../arcade/catalog.ts";

type Message = Record<string, unknown>;
export type ArcadeLink = ArcadeNet & {
  id: ArcadeId;
  setPaused: (paused: boolean) => void;
  onPause: (listener: (paused: boolean) => void) => () => void;
};

// The game streams inputs or snapshots separately from the pause menu. A
// phone can resume only its own pause, even when both open the menu at once.
export function arcadeChannel(
  id: ArcadeId,
  seat: 1 | 2,
  write: (frame: Message) => void,
) {
  let data: ((msg: Message) => void) | undefined;
  let pause: ((paused: boolean) => void) | undefined;
  let remotePaused = false;
  const pending: Message[] = [];
  const link: ArcadeLink = {
    id,
    seat,
    send(payload) {
      write({ payload });
    },
    setPaused(paused) {
      write({ paused });
    },
    onPause(listener) {
      pause = listener;
      listener(remotePaused);
      return () => {
        if (pause === listener) pause = undefined;
      };
    },
    subscribe(listener) {
      data = listener;
      for (const msg of pending.splice(0)) listener(msg);
      return () => {
        if (data === listener) data = undefined;
      };
    },
  };
  function receive({ paused, payload }: Message) {
    if (typeof paused === "boolean") {
      remotePaused = paused;
      pause?.(paused);
      return;
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload))
      throw Error("Invalid arcade frame");
    if (data) data(payload as Message);
    // A first input can arrive in the same TCP read as the start message,
    // before React mounts the game.
    else if (pending.length < 64) pending.push(payload as Message);
    else throw Error("Arcade input overflow");
  }
  return { link, receive };
}
