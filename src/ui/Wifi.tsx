import { useRef, useEffect, useState } from "react";
import { Text, TextInput, ScrollView, BackHandler } from "react-native";
import { Button, Library, Match } from "./Match";
import { initial } from "../core/roster";
import { localAddress, type Link } from "../network/session";
import { connect } from "../network/connect";
import { s } from "./theme";
import type { useEffects } from "./effects";
export function Wifi({
  exit,
  motion,
  ...effects
}: ReturnType<typeof useEffects> & { exit: () => void; motion: boolean }) {
  const [status, say] = useState(""),
    [ip, address] = useState(""),
    [pin, code] = useState(""),
    [link, update] = useState<Link | null>(null);
  const cleanup = useRef<() => void>(() => {});
  const [hosting, host] = useState(false);
  useEffect(() => () => cleanup.current(), []);
  function reset() {
    cleanup.current();
    say("");
    host(false);
    update(null);
  }
  useEffect(() => {
    if (link) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (status || hosting) reset();
      else exit();
      return true;
    });
    return () => sub.remove();
  });
  function begin(config: Parameters<typeof connect>[0]) {
    say("Connecting…");
    try {
      cleanup.current = connect(config, say, update);
    } catch {
      say("Wi-Fi requires a native build with local network access.");
    }
  }
  if (link)
    return (
      <Match
        {...effects}
        id={link.id}
        draft={initial}
        exit={exit}
        link={link}
        motion={motion}
      />
    );
  return (
    <ScrollView
      contentContainerStyle={s.body}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.title}>Wi-Fi table</Text>
      <Button
        label={status || hosting ? "Cancel" : "Back"}
        press={status || hosting ? reset : exit}
      />
      {status ? (
        <Text selectable style={s.text}>
          {status}
        </Text>
      ) : hosting ? (
        <Library draft={initial} pick={(id) => begin({ id })} />
      ) : (
        <>
          <Text style={s.text}>
            Connect both phones to the same trusted Wi-Fi or personal hotspot.
            The host plays first. Keep both apps open.
          </Text>
          <Text>
            Local play uses an unencrypted connection. Closing either connection
            ends the match.
          </Text>
          <Button primary label="Host a game" press={() => host(true)} />
          <Text style={s.label}>JOIN AS PLAYER 2</Text>
          <TextInput
            style={s.seat}
            placeholder="Host IPv4 address"
            placeholderTextColor="#53625D"
            accessibilityLabel="Host IPv4 address"
            keyboardType="decimal-pad"
            autoCapitalize="none"
            value={ip}
            onChangeText={address}
          />
          <TextInput
            style={s.seat}
            placeholder="Six-digit code"
            placeholderTextColor="#53625D"
            accessibilityLabel="Six-digit code"
            keyboardType="number-pad"
            maxLength={6}
            value={pin}
            onChangeText={code}
          />
          <Button
            label="Join game"
            press={() =>
              localAddress(ip.trim()) && /^\d{6}$/.test(pin)
                ? begin({ ip: ip.trim(), code: pin })
                : say("Enter a private IPv4 address and six-digit code.")
            }
          />
        </>
      )}
    </ScrollView>
  );
}
