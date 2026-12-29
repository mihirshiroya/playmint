import { act, render, screen, fireEvent } from "@testing-library/react-native";
import App from "../App";
const mockPlay = jest.fn();
jest.mock("expo-audio", () => ({
  useAudioPlayer: () => ({
    isLoaded: true,
    seekTo: async () => {},
    play: mockPlay,
  }),
}));
jest.mock("expo-haptics", () => ({
  selectionAsync: async () => {},
  impactAsync: async () => {},
  ImpactFeedbackStyle: { Heavy: "heavy" },
  notificationAsync: async () => {},
  NotificationFeedbackType: { Success: "success" },
}));
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);
const press = (text) => fireEvent.press(screen.getByText(text));
const input = (n) => screen.getByLabelText("Seat " + n + " name");
beforeEach(async () => {
  await render(<App />);
  expect(screen.getByText("Welcome!")).toBeTruthy();
  await press("Set up a table");
});
test("defaults to two local seats and reviews without start", async () => {
  for (const name of ["Local", "2 players"])
    expect(screen.getByRole("radio", { name, selected: true })).toBeTruthy();
  await press("Review table");
  expect(screen.getByText("Player 2")).toBeTruthy();
  expect(screen.queryByText(/start/i)).toBeNull();
});
test("edit and review again", async () => {
  await fireEvent.changeText(input(1), "Ada");
  await press("Review table");
  expect(screen.getByText("Ada")).toBeTruthy();
  await fireEvent.press(screen.getByLabelText("Edit"));
  await fireEvent.changeText(input(1), "Max");
  await press("Review table");
  expect(screen.getByText("Max")).toBeTruthy();
});
test("restores local count and names", async () => {
  await press("4 players");
  await fireEvent.changeText(input(4), "Lee");
  await fireEvent.changeText(input(2), "Jo");
  await press("Solo");
  expect(screen.queryByLabelText("Seat 2 name")).toBeNull();
  await press("1 vs AI");
  expect(screen.getByText("Computer")).toBeTruthy();
  await press("Local");
  expect(input(2).props.value).toBe("Jo");
  expect(input(4).props.value).toBe("Lee");
});
test("sound switch silences cues without blocking navigation", async () => {
  await fireEvent.press(screen.getByLabelText("Open settings"));
  await press("Sound on");
  mockPlay.mockClear();
  await fireEvent.press(screen.getByLabelText("Back"));
  await press("Review table");
  expect(screen.getByText("Your table")).toBeTruthy();
  expect(mockPlay).not.toHaveBeenCalled();
});
test("player portrait follows the seat across review and play", async () => {
  await fireEvent.press(screen.getByLabelText("Choose character for seat 1"));
  await fireEvent.press(screen.getByLabelText("Ember"));
  await press("Review table");
  expect(screen.getByLabelText("Ember character")).toBeTruthy();
  await press("Choose a game");
  await press("Checkers");
  expect(screen.getByLabelText("Ember character")).toBeTruthy();
});
test("play through victory and reset for rematch", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Tic-Tac-Toe");
  for (const [index, key] of ["A1", "A2", "B1", "B2", "C1"].entries()) {
    const n = (index % 2) + 1;
    expect(
      screen.getByLabelText("Player " + n + ", to move, player " + n),
    ).toBeTruthy();
    expect(screen.getAllByText("▼ TO MOVE")).toHaveLength(1);
    await fireEvent.press(screen.getByLabelText(key));
  }
  expect(screen.queryByText("▼ TO MOVE")).toBeNull();
  expect(screen.getByText("★ Winner")).toBeTruthy();
  expect(screen.getByText(/Player 1 wins/)).toBeTruthy();
  await press("Rematch");
  expect(screen.getByLabelText("Player 1, to move, player 1")).toBeTruthy();
  expect(screen.getByLabelText("A1")).toBeTruthy();
});
test("fleet handoff hides boards", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Battleship");
  await press("Reveal board");
  await fireEvent.press(screen.getAllByLabelText("A1")[0]);
  expect(screen.getByText("Pass to Player 2")).toBeTruthy();
  expect(screen.queryByText("YOUR FLEET")).toBeNull();
});
test.each([
  "Checkers",
  "Gomoku",
  "Go",
  "Reversi",
  "Dots and Boxes",
  "Ultimate Tic-Tac-Toe",
  "Four in a Row",
  "Ludo",
  "Snakes and Ladders",
])("open and leave %s", async (title) => {
  await press("Review table");
  await press("Choose a game");
  await press(title);
  expect(screen.getByText(/Player 1 to play/)).toBeTruthy();
  await press("Menu");
  await press("Leave match");
  expect(screen.getByText("Playroom")).toBeTruthy();
});
test("dice result stays visible on a race turn", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Snakes and Ladders");
  await press("Roll dice");
  expect(screen.getByText(/Rolled [1-6]/)).toBeTruthy();
  expect(screen.getByText(/Player 2 to play/)).toBeTruthy();
});
test("AI answers the opening move", async () => {
  await press("1 vs AI");
  await press("Review table");
  await press("Choose a game");
  await press("Tic-Tac-Toe");
  await fireEvent.press(screen.getByLabelText("A1"));
  expect(screen.getByText("▼ THINKING")).toBeTruthy();
  expect(await screen.findByText("○", {}, { timeout: 3000 })).toBeTruthy();
  expect(screen.getByText("▼ YOUR TURN")).toBeTruthy();
});
import { games } from "../src/games";
import { start } from "../src/games/base";
import { from, to } from "../src/games/axial";
test.each([
  "hex",
  "havannah",
  "chinese",
  "drift",
  "orbit",
  "bloom",
  "pulse",
  "market",
  "flock",
])("play an opening turn in %s", async (id) => {
  const g = games[id],
    state = start(g);
  const action = g.moves(state)[0];
  const cell = (i) =>
    screen.getByLabelText(
      new RegExp(
        "^" +
          String.fromCharCode(65 + (i % g.w)) +
          (Math.floor(i / g.w) + 1) +
          "( |$)",
      ),
    );
  await press("Review table");
  await press("Choose a game");
  await press(g.title);
  if (g.pair) {
    await fireEvent.press(cell(from(action)));
    expect(screen.getByText("CHOOSE A GREEN DESTINATION")).toBeTruthy();
  }
  await fireEvent.press(cell(to(action)));
  expect(screen.getByText(/Player 2 to play/)).toBeTruthy();
});
test("Ludo allows selecting a playable pawn on the board", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Ludo");
  const rng = jest.spyOn(Math, "random").mockReturnValue(0.99);
  try {
    await press("Roll dice");
    await fireEvent.press(
      await screen.findByLabelText(/move token 1/, {}, { timeout: 2500 }),
    );
    expect(screen.getByText(/Moved token 1/)).toBeTruthy();
    expect(
      await screen.findByText("Roll dice", {}, { timeout: 2500 }),
    ).toBeTruthy();
  } finally {
    rng.mockRestore();
  }
});
test("Reversi keeps its last capture when zoom and rules change", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Reversi");
  await fireEvent.press(screen.getByLabelText(/^D3/));
  await press("Zoom in");
  await press("+  How to play");
  expect(screen.getByText(/Bracket enemy/)).toBeTruthy();
  expect(screen.getByLabelText("D4 player 1")).toBeTruthy();
  await press("Fit board");
  expect(screen.getByText("Flipped 1")).toBeTruthy();
});
test("memory reveals only the selected card", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Memory Match");
  await fireEvent.press(screen.getByLabelText("Card 1, hidden"));
  expect(screen.getByText("Find the matching card")).toBeTruthy();
  expect(screen.getAllByLabelText(/, hidden$/)).toHaveLength(15);
});
test("math answer advances the turn", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Quick Math");
  await fireEvent.press(screen.getAllByLabelText(/^Answer /)[0]);
  expect(screen.getByText(/Player 2 to play/)).toBeTruthy();
});
test("computer level defaults to Moderate and follows the match", async () => {
  await press("1 vs AI");
  expect(
    screen.getByRole("radio", { name: "Moderate", selected: true }),
  ).toBeTruthy();
  await press("Beginner");
  await press("Review table");
  await press("Choose a game");
  await press("Tic-Tac-Toe");
  expect(screen.getByText("Beginner AI")).toBeTruthy();
});
test("a miss conceals both faces, then a pair credits the next player", async () => {
  await press("Review table");
  await press("Choose a game");
  const rng = jest.spyOn(Math, "random").mockReturnValue(0.999);
  try {
    await press("Memory Match");
  } finally {
    rng.mockRestore();
  }
  const flip = (i) =>
    fireEvent.press(screen.getByLabelText("Card " + i + ", hidden"));
  await flip(1);
  await flip(2);
  expect(screen.getAllByLabelText(/, hidden$/)).toHaveLength(14);
  await screen.findByLabelText("Card 1, hidden", {}, { timeout: 2500 });
  await flip(1);
  await flip(9);
  expect(screen.getByText("1/8 PAIRS")).toBeTruthy();
  expect(screen.getByLabelText("Player 2, to move, player 2")).toBeTruthy();
  expect(screen.getAllByLabelText(/, matched$/)).toHaveLength(2);
  expect(screen.getByText(/Player 2 to play/)).toBeTruthy();
});

test("the marker follows all four seats even with duplicate names", async () => {
  await press("4 players");
  for (let seat = 1; seat <= 4; seat++)
    await fireEvent.changeText(input(seat), "Sam");
  await press("Review table");
  await press("Choose a game");
  await press("Quick Math");
  for (const n of [1, 2, 3, 4, 1]) {
    expect(screen.getByLabelText("Sam, to move, player " + n)).toBeTruthy();
    expect(screen.getAllByText("▼ TO MOVE")).toHaveLength(1);
    await fireEvent.press(screen.getAllByLabelText(/^Answer /)[0]);
  }
});

test.each(["Sumo Clash", "Blade Spin"])(
  "arcade game %s supports pause, sound toggle and return",
  async (title) => {
    await press("Review table");
    await press("Choose a game");
    await press("Arcade");
    expect(screen.queryByText("Checkers")).toBeNull();
    await press(title);
    if (title === "Sumo Clash") {
      await press("Start bout");
      expect(screen.getByText(/Drag to steer/)).toBeTruthy();
    } else {
      expect(screen.getByLabelText("Throw knife")).toBeTruthy();
    }
    await fireEvent.press(screen.getByLabelText("Mute sound"));
    expect(screen.getByLabelText("Enable sound")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Pause game"));
    await press("Resume");
    await fireEvent.press(screen.getByLabelText("Pause game"));
    await press("Leave match");
    expect(screen.getByText("Playroom")).toBeTruthy();
  },
);
test("solo launches the five-stage challenge", async () => {
  await press("Solo");
  await press("Review table");
  await press("Choose a game");
  await press("Blade Spin");
  expect(screen.getByText("1 / 5")).toBeTruthy();
});

test("a double tap in flight only plants one knife", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Blade Spin");
  jest.useFakeTimers();
  try {
    await fireEvent(screen.getByTestId("blade-arena"), "layout", {
      nativeEvent: { layout: { width: 360, height: 600 } },
    });
    for (let i = 0; i < 2; i++)
      await fireEvent(screen.getByLabelText("Throw knife"), "pressIn");
    await act(async () => {
      jest.advanceTimersByTime(240);
    });
    expect(screen.getByText(/4 LEFT/)).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

const chessTap = async (...squares) => {
  for (const square of squares)
    await fireEvent.press(
      screen.getByLabelText(new RegExp("^" + square + "( |$)")),
    );
};
test("chess rejects an illegal move, plays Fool's Mate, flips and resets", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Chess");
  expect(screen.getByText("White · Player 1 to play")).toBeTruthy();
  await chessTap("f2", "f5");
  expect(screen.getByLabelText("f2 White pawn")).toBeTruthy();
  await chessTap("f2", "f3");
  expect(screen.getByText("Black · Player 2 to play")).toBeTruthy();
  await press("Flip board");
  await chessTap("e7", "e5", "g2", "g4", "d8", "h4");
  expect(screen.getByText("Black · Player 2 wins!")).toBeTruthy();
  expect(screen.getByText(/Qh4# · Checkmate/)).toBeTruthy();
  await press("Rematch");
  expect(screen.getByLabelText("d8 Black queen")).toBeTruthy();
  expect(screen.queryByText(/Checkmate/)).toBeNull();
});
test("promotion requires an explicit choice and can be cancelled", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Chess");
  await chessTap(
    "a2",
    "a4",
    "h7",
    "h5",
    "a4",
    "a5",
    "h5",
    "h4",
    "a5",
    "a6",
    "h4",
    "h3",
    "a6",
    "b7",
    "h3",
    "g2",
    "b7",
    "a8",
  );
  for (const piece of ["queen", "rook", "bishop", "knight"])
    expect(screen.getByLabelText("Promote to " + piece)).toBeTruthy();
  await press("Cancel");
  expect(screen.getByLabelText("b7 White pawn")).toBeTruthy();
  await chessTap("a8");
  await fireEvent.press(screen.getByLabelText("Promote to knight"));
  expect(screen.getByLabelText("a8 White knight")).toBeTruthy();
  expect(screen.getByLabelText("Captured rook, pawn")).toBeTruthy();
}, 15000);
test("chess AI responds once and returns the move to White", async () => {
  await press("1 vs AI");
  await press("Review table");
  await press("Choose a game");
  await press("Chess");
  await chessTap("e2", "e4");
  expect(screen.getByText(/Computer is thinking/)).toBeTruthy();
  expect(
    await screen.findByText("White · Player 1 to play", {}, { timeout: 4000 }),
  ).toBeTruthy();
  expect(screen.getByLabelText("e4 White pawn")).toBeTruthy();
});
test("resignation takes confirmation and never leaks into a rematch", async () => {
  await press("Review table");
  await press("Choose a game");
  await press("Chess");
  await press("Resign");
  await press("Keep playing");
  await chessTap("e2", "e4");
  await press("Resign");
  await press("Confirm resignation");
  expect(screen.getByText("White · Player 1 wins!")).toBeTruthy();
  expect(screen.getByText("Black resigned")).toBeTruthy();
  await press("Rematch");
  expect(screen.getByText("Resign")).toBeTruthy();
});
