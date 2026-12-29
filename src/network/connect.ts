import type TCP from "react-native-tcp-socket";

import {
  room,
  reader,
  encode,
  port,
  enter,
  replay,
  type Frame,
  type Link,
} from "./session";
import { isArcade, type PlayId } from "../arcade/catalog";
import { arcadeChannel, type ArcadeLink } from "./arcade";
export type RoomLink = Link | ArcadeLink;
type Socket = InstanceType<typeof TCP.Socket>;
export function connect(
  config: { id: PlayId; name: string; ip?: string },
  status: (text: string, start?: () => void) => void,
  update: (link: RoomLink | null) => void,
) {
  const tcp = require("react-native-tcp-socket") as typeof TCP;
  const hosting = !config.ip;
  const host = hosting && !isArcade(config.id) ? room(config.id) : null;
  let channel: ReturnType<typeof arcadeChannel> | undefined;
  function startArcade(socket: Socket) {
    if (!isArcade(config.id)) throw Error("Not an arcade game");
    socket.setNoDelay(true);
    channel = arcadeChannel(config.id, hosting ? 1 : 2, (msg) => {
      if (!stopped && socket === peer) write(socket, msg);
    });
    update(channel.link);
  }

  let stopped = false,
    peer: Socket | undefined,
    server: InstanceType<typeof TCP.Server> | undefined,
    frame: Frame | undefined;
  const sockets = new Set<Socket>();
  function cleanup() {
    stopped = true;
    for (const s of sockets) s.destroy();
    if (server?.listening) server.close();
  }
  function fail(reason: string) {
    if (stopped) return;
    cleanup();
    update(null);
    status(reason);
  }
  function write(socket: Socket, msg: unknown) {
    socket.write(encode(msg));
  }
  function display(f: Frame) {
    frame = f;
    update({
      ...f,
      seat: host ? 1 : 2,
      send(action: number) {
        if (stopped || !peer || f !== frame) return;
        if (host) apply(1, f.revision, action);
        else write(peer, { action, revision: f.revision });
      },
    });
  }
  function apply(seat: number, revision: unknown, action: unknown) {
    const result = host?.play(seat, revision, action);
    if (!peer || !result) return;
    write(peer, result.event);
    display(result.frame);
  }
  function wire(socket: Socket) {
    if (stopped || peer || sockets.size >= 3) {
      socket.destroy();
      return;
    }
    sockets.add(socket);
    socket.setEncoding("utf8");
    const timer = setTimeout(() => {
      if (socket !== peer) socket.destroy();
    }, 12000);
    socket.on("close", () => {
      clearTimeout(timer);
      sockets.delete(socket);
      if (socket === peer || !hosting)
        fail("Room closed. Return to nearby rooms.");
    });
    socket.on("error", () => {
      socket.destroy();
      if (!hosting || socket === peer)
        fail("Connection lost. Rejoin on the same Wi-Fi network.");
    });
    const read = reader((msg) => {
      if (stopped || (peer && socket !== peer)) return;
      if (!peer) {
        if (
          msg.room !== config.name ||
          msg.id !== config.id ||
          msg.phase !== (hosting ? "join" : "ready")
        ) {
          socket.destroy();
          return;
        }
        clearTimeout(timer);
        peer = socket;
        socket.setKeepAlive(true, 5000);
        if (hosting) {
          write(socket, { room: config.name, id: config.id, phase: "ready" });
          status("ready", () => {
            if (stopped || frame || channel || peer !== socket) return;
            if (!host) {
              write(socket, { id: config.id, phase: "start" });
              startArcade(socket);
              return;
            }
            write(socket, host.join());
            display(host.initial());
          });
        } else status("waiting");
      } else if (channel) channel.receive(msg);
      else if (isArcade(config.id)) {
        if (!hosting && msg.phase === "start" && msg.id === config.id)
          startArcade(socket);
        else socket.destroy();
      } else if (host) {
        if (frame) apply(2, msg.revision, msg.action);
      } else if (frame) display(replay(frame, msg));
      else if (msg.id === config.id) display(enter(msg));
      else socket.destroy();
    });
    socket.on("data", (data) => {
      try {
        read(data.toString());
      } catch {
        socket.destroy();
      }
    });
  }
  if (!config.ip) {
    server = tcp.createServer(wire);
    server.on("error", () =>
      fail("Unable to host. Check local network permissions and try again."),
    );
    server.listen({ port, host: "0.0.0.0", reuseAddress: true }, () => {
      if (stopped) {
        server?.close();
        return;
      }
      status("listening");
    });
  } else {
    const client = tcp.createConnection(
      { host: config.ip, port, connectTimeout: 10000 },
      () => write(client, { room: config.name, id: config.id, phase: "join" }),
    );
    wire(client);
  }
  return cleanup;
}
