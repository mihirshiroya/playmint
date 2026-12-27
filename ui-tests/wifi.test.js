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
