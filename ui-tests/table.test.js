import { render, screen, fireEvent } from "@testing-library/react-native";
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
});
test("defaults to two local seats and reviews without start", async () => {
  for (const name of ["Local", "2"])
    expect(screen.getByRole("radio", { name, selected: true })).toBeTruthy();
  await press("Review table");
  expect(screen.getByText("Player 2")).toBeTruthy();
  expect(screen.queryByText(/start/i)).toBeNull();
});
test("edit and review again", async () => {
  await fireEvent.changeText(input(1), "Ada");
  await press("Review table");
  expect(screen.getByText("Ada")).toBeTruthy();
  await press("Edit");
  await fireEvent.changeText(input(1), "Max");
  await press("Review table");
  expect(screen.getByText("Max")).toBeTruthy();
});
test("restores local count and names", async () => {
  await press("4");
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
  mockPlay.mockClear();
  await press("Solo");
  expect(mockPlay).toHaveBeenCalledTimes(1);
  await press("Sound on");
  await press("Review table");
  expect(screen.getByText("Your table")).toBeTruthy();
  expect(mockPlay).toHaveBeenCalledTimes(1);
  await press("Sound off");
  await press("Edit");
  expect(mockPlay).toHaveBeenCalledTimes(2);
});
