import type TCP from "react-native-tcp-socket";
import { getRandomBytes } from "expo-crypto";
import { getIpAddressAsync } from "expo-network";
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
import type { Id } from "../games";
type Socket = InstanceType<typeof TCP.Socket>;
export function connect(
  config: { id: Id } | { ip: string; code: string },
  status: (text: string) => void,
  update: (link: Link | null) => void,
) {
  const tcp = require("react-native-tcp-socket") as typeof TCP;
  const host = "id" in config ? room(config.id) : null;
  const pin = Array.from(getRandomBytes(6), (x) => x % 10).join("");
  let stopped = false,
    peer: Socket | undefined,
    server: InstanceType<typeof TCP.Server> | undefined,
    frame: Frame | undefined,
    attempts = 0;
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
      send(action) {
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
      if (socket === peer || !host)
        fail("Connection closed. Check the address and code, then reconnect.");
    });
    socket.on("error", () => {
      socket.destroy();
      if (!host || socket === peer)
        fail("Connection lost. Rejoin on the same Wi-Fi network.");
    });
    const read = reader((msg) => {
      if (stopped || (peer && socket !== peer)) return;
      if (!peer) {
        if (host && msg.pin !== pin) {
          socket.destroy();
          if (++attempts >= 5)
            fail("Too many incorrect codes. Host a new table.");
          return;
        }
        clearTimeout(timer);
        peer = socket;
        socket.setKeepAlive(true, 5000);
        if (host) {
          write(socket, host.join());
          display(host.initial());
        } else display(enter(msg));
      } else if (host) apply(2, msg.revision, msg.action);
      else if (frame) display(replay(frame, msg));
    });
    socket.on("data", (data) => {
      try {
        read(data.toString());
      } catch {
        socket.destroy();
      }
    });
  }
  if ("id" in config) {
    server = tcp.createServer(wire);
    server.on("error", () =>
      fail("Unable to host. Check local network permissions and try again."),
    );
    server.listen({ port, host: "0.0.0.0", reuseAddress: true }, () => {
      if (stopped) {
        server?.close();
        return;
      }
      getIpAddressAsync()
        .catch(() => "")
        .then((ip) => {
          if (!stopped)
            status(
              "Code  " +
                pin +
                "\nWi-Fi  " +
                (ip && ip !== "0.0.0.0" ? ip : "See network settings") +
                "\nOn a hotspot, use the router or gateway IP shown on the joining phone.",
            );
        });
    });
  } else {
    const client = tcp.createConnection(
      { host: config.ip, port, connectTimeout: 10000 },
      () => write(client, { pin: config.code }),
    );
    wire(client);
  }
  return cleanup;
}
