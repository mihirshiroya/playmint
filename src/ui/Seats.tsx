import { useState } from "react";
import { Avatar, Characters } from "./Characters";
import { Text, View, TextInput, Pressable } from "react-native";
import { ink, s, muted } from "./theme";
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
        [
          s.choice,
          { minHeight: 42, padding: 4, backgroundColor: "transparent" },
        ],
        selected && { backgroundColor: ink },
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.text, { fontSize: 14 }, selected && { color: "white" }]}>
        {label}
      </Text>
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
  const [seat, edit] = useState<number | null>(null);
  return (
    <>
      {seat !== null && onChange && (
        <Characters
          draft={draft}
          seat={seat}
          close={() => edit(null)}
          change={onChange}
        />
      )}
      {buildRoster(draft).map(({ number, name, control }) => (
        <View
          key={number}
          style={[
            s.seat,
            {
              padding: 6,
              paddingRight: 16,
              borderRadius: 40,
              borderWidth: 0,
              gap: 10,
            },
          ]}
        >
          <Pressable
            accessibilityLabel={"Choose character for seat " + number}
            accessibilityRole="button"
            disabled={!onChange}
            onPress={() => edit(number - 1)}
          >
            <Avatar id={draft.characters?.[number - 1] ?? number - 1} />
            {onChange && (
              <Text
                style={{
                  position: "absolute",
                  right: -2,
                  bottom: 0,
                  color: "white",
                  backgroundColor: "black",
                  borderRadius: 9,
                  width: 17,
                  height: 17,
                  textAlign: "center",
                  fontSize: 13,
                }}
              >
                +
              </Text>
            )}
          </Pressable>
          <View style={{ flex: 1 }}>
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
          <Text style={{ fontSize: 13 }}>Seat {number}</Text>
        </View>
      ))}
    </>
  );
}
