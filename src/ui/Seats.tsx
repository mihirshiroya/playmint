import { Text, View, TextInput, Pressable } from "react-native";
import { colors, ink, s, muted } from "./theme";
import { buildRoster, limit, type Draft } from "../core/roster";
export function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, selected }}
      onPress={onPress}
      style={({ pressed }) => [
        s.choice,
        selected && { backgroundColor: ink },
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.text, selected && { color: "white" }]}>{label}</Text>
    </Pressable>
  );
}
export function Seats({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange?: (draft: Draft) => void;
}) {
  return (
    <>
      {buildRoster(draft).map(({ number, name, control }) => (
        <View key={number} style={s.seat}>
          <View style={[s.chip, { backgroundColor: colors[number - 1] }]}>
            <Text style={s.text}>{number}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>
              SEAT {number} · {control.toUpperCase()}
            </Text>
            {onChange && control === "human" ? (
              <TextInput
                style={s.input}
                placeholder={"Player " + number}
                placeholderTextColor={muted}
                accessibilityLabel={"Seat " + number + " name"}
                value={draft.names[number - 1]}
                autoCorrect={false}
                returnKeyType="done"
                onChangeText={(value) => {
                  const names: [...Draft["names"]] = [...draft.names];
                  names[number - 1] = limit(value);
                  onChange({ ...draft, names });
                }}
              />
            ) : (
              <Text style={s.text}>{name}</Text>
            )}
          </View>
        </View>
      ))}
    </>
  );
}
