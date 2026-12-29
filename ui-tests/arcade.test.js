import { render, fireEvent, act } from "@testing-library/react-native";
import { Blade } from "../src/arcade/Blade";
import { Sumo } from "../src/arcade/Sumo";
import { arcadeChannel } from "../src/network/arcade";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
const advance = (ms) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
async function pair(id, Game) {
  const host = arcadeChannel(id, 1, (d) => guest.receive(d));
  const guest = arcadeChannel(id, 2, (d) => host.receive(d));
  const props = {
    names: ["A", "B"],
    mode: "local2",
    difficulty: "Moderate",
    motion: true,
    paused: false,
    cue: jest.fn(),
  };
  const first = jest.fn(),
    second = jest.fn();
  const screen = await render(
    <>
      <Game {...props} net={host.link} finish={first} />
      <Game {...props} net={guest.link} finish={second} />
    </>,
  );
  return { screen, first, second };
}
test("both phones resolve the same three rounds of throws", async () => {
  const { screen, first, second } = await pair("blade", Blade);
  for (const n of screen.getAllByTestId("blade-arena"))
    await fireEvent(n, "layout", {
      nativeEvent: { layout: { width: 360, height: 612 } },
    });
  for (let i = 0; i < 42 && !first.mock.calls.length; i++) {
    const active = screen
      .getAllByLabelText("Throw knife")
      .find((el) => !el.props.accessibilityState.disabled);
    if (active) await fireEvent(active, "pressIn");
    await advance(1300);
  }
  await advance(2000);
  expect(first).toHaveBeenCalledTimes(1);
  expect(first.mock.calls).toEqual(second.mock.calls);
}, 30000);
test("guest steers a wrestler across the rope and both phones see the result", async () => {
  const { screen } = await pair("sumo", Sumo);
  await fireEvent.press(screen.getByText("Start bout"));
  await advance(1700);
  const guest = screen.getAllByTestId("sumo-pads")[1];
  const drag = (pageX) => ({
    nativeEvent: {
      changedTouches: [{ identifier: 2, pageX, pageY: 200, locationX: 58 }],
    },
  });
  await fireEvent(guest, "touchStart", drag(40));
  await fireEvent(guest, "touchMove", drag(92));
  await advance(1180);
  expect(screen.getAllByText("1 : 0")).toHaveLength(2);
});
