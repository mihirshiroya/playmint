import { useWindowDimensions } from "react-native";
import { Image, Modal, Pressable, Text, View, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { s } from "./theme";
import type { Draft } from "../core/roster";

// Sprite windows use the original artwork's 440-unit coordinate system.
const windows = [
  [17, 220, 175],
  [230, 13, 175],
  [231, 265, 92],
  [340, 269, 90],
];
const animals = [
  require("../../assets/characters/Fox.png"),
  require("../../assets/characters/Panda.png"),
  require("../../assets/characters/Lion.png"),
  require("../../assets/characters/Unicorn.png"),
  require("../../assets/characters/Frog.png"),
  require("../../assets/characters/Koala.png"),
  require("../../assets/characters/Rabbit.png"),
  require("../../assets/characters/Penguin.png"),
];
const names = [
  "Ace",
  "Sunny",
  "Dash",
  "Kiwi",
  "Ember",
  "Bao",
  "Leo",
  "Nova",
  "Hop",
  "Koko",
  "Pip",
  "Chill",
];
const tones = [
  "#FFD764",
  "#81BBFF",
  "#FFB591",
  "#B8A1FF",
  "#FFE67D",
  "#8AE8D2",
  "#B8D6FF",
  "#FFA8DC",
  "#DBFA7E",
  "#FFD6A2",
  "#C1ACFF",
  "#9BE0FF",
];
export function Avatar({ id, size = 44 }: { id: number; size?: number }) {
  const crop = windows[id];
  return (
    <View
      accessible
      accessibilityLabel={names[id] + " character"}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tones[id],
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {crop ? (
        <Image
          source={require("../../assets/mascots.png")}
          style={{
            position: "absolute",
            width: (size * 440) / crop[2],
            height: (size * 440) / crop[2],
            left: (-size * crop[0]) / crop[2],
            top: (-size * crop[1]) / crop[2],
          }}
        />
      ) : (
        <Image
          source={animals[id - 4]}
          style={{ width: size * 0.91, height: size * 0.91 }}
        />
      )}
    </View>
  );
}
export function Characters({
  draft,
  seat,
  close,
  change,
}: {
  draft: Draft;
  seat: number;
  close: () => void;
  change: (draft: Draft) => void;
}) {
  const { height } = useWindowDimensions();
  const ids = draft.characters ?? [0, 1, 2, 3];
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "#11122877",
        }}
      >
        <Pressable
          accessibilityLabel="Close characters"
          onPress={close}
          style={{ flex: 1 }}
        />
        <LinearGradient
          colors={["#CCFF53", "#fff"]}
          style={{
            borderTopLeftRadius: 36,
            borderTopRightRadius: 36,
            maxHeight: "92%",
          }}
        >
          <ScrollView contentContainerStyle={[s.body, { paddingBottom: 40 }]}>
            <Text style={[s.label, { textAlign: "center" }]}>
              SEAT {seat + 1}
            </Text>
            <Text style={[s.title, { fontSize: 30, textAlign: "center" }]}>
              Pick your character
            </Text>
            <View
              style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 14 }}
            >
              {names.map((name, id) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityState={{ selected: ids[seat] === id }}
                  onPress={() => {
                    const next = [...ids],
                      other = next.indexOf(id);
                    if (other !== -1) next[other] = ids[seat];
                    next[seat] = id;
                    change({ ...draft, characters: next });
                    close();
                  }}
                  style={({ pressed }) => [
                    { width: "33.33%", alignItems: "center", gap: 4 },
                    pressed && s.pressed,
                  ]}
                >
                  <View
                    style={{
                      borderRadius: 50,
                      padding: 3,
                      backgroundColor: ids[seat] === id ? "black" : "white",
                    }}
                  >
                    <Avatar id={id} size={height < 700 ? 54 : 68} />
                  </View>
                  <Text style={s.text}>{name}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={close} style={s.action}>
              <Text style={[s.text, { color: "white" }]}>Cancel</Text>
            </Pressable>
          </ScrollView>
        </LinearGradient>
      </View>
    </Modal>
  );
}
