import { connect } from "../src/network/connect";
jest.mock("react-native-tcp-socket", () => require("node:net"));
jest.mock("expo-network", () => ({
  getIpAddressAsync: async () => "127.0.0.1",
}));
jest.mock("expo-crypto", () => ({ getRandomBytes: () => [1, 2, 3, 4, 5, 6] }));
test("two connections pair and acknowledge host and guest actions", async () => {
  let stopHost, stopGuest, start;
  const config = { id: "tic", name: "Mint" };
  try {
    await new Promise((ok, fail) => {
      stopHost = connect(
        config,
        (status, run) => {
          if (status === "ready") {
            start = run;
            return;
          }
          if (status !== "listening") return fail(Error(status));
          stopGuest = connect(
            { ...config, ip: "127.0.0.1" },
            (m) => (m === "waiting" ? start() : fail(Error(m))),
            (f) => {
              if (f?.revision === 1) f.send(0);
              if (f?.revision === 2) {
                try {
                  expect(f.state.b.slice(0, 5)).toEqual([2, 0, 0, 0, 1]);
                  ok();
                } catch (e) {
                  fail(e);
                }
              }
            },
          );
        },
        (f) => {
          if (f?.revision === 0) f.send(4);
        },
      );
    });
  } finally {
    stopGuest?.();
    stopHost?.();
  }
});

test.each(["sumo", "blade"])(
  "%s starts only on host command and delivers inputs and pauses in both directions",
  async (id) => {
    let stopHost, stopGuest, run, host, guest;
    const table = { id, name: "Mint ABCDE" };
    try {
      const exchange = await new Promise((resolve, reject) => {
        stopHost = connect(
          table,
          (status, start) => {
            if (status === "ready") {
              run = start;
              return;
            }
            if (status !== "listening") return reject(Error(status));
            stopGuest = connect(
              { ...table, ip: "127.0.0.1" },
              (phase) => {
                if (phase !== "waiting") return reject(Error(phase));
                run();
              },
              (link) => {
                if (!link) return;
                guest = link;
                link.subscribe((msg) => link.send({ reply: msg.tick }));
                link.onPause((p) => {
                  if (p) link.setPaused(true);
                });
              },
            );
          },
          (link) => {
            if (!link) return;
            host = link;
            let reply;
            link.subscribe((msg) => {
              reply = msg.reply;
            });
            link.onPause((p) => {
              if (p) resolve(reply);
            });
            link.send({ tick: 5 });
            link.setPaused(true);
          },
        );
      });
      expect(exchange).toBe(5);
      expect([host.id, guest.id, host.seat, guest.seat]).toEqual([
        id,
        id,
        1,
        2,
      ]);
    } finally {
      stopGuest?.();
      stopHost?.();
    }
  },
);
