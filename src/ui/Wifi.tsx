import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  BackHandler,
  NativeModules,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFonts } from "expo-font";
import { games } from "../games";
import { arcade, type PlayId } from "../arcade/catalog";
import { Arcade } from "../arcade/Arcade";
import { Button, Library, Match } from "./Match";
import { initial } from "../core/roster";
import { localAddress, port } from "../network/session";
import { connect, type RoomLink } from "../network/connect";
import { s } from "./theme";
import type { useEffects } from "./effects";
const library = { ...games, ...arcade };
const type = "turntable";
type Table = Parameters<typeof connect>[0];
function Nearby({ join }: { join: (table: Table) => void }) {
  const { useZeroconf } =
    require("react-native-zeroconf") as typeof import("react-native-zeroconf");
  const { services, error, restart } = useZeroconf({ type });
  const tables = services.flatMap((service) => {
    const ip = service.addresses.find(localAddress),
      id = service.txt?.game;
    return ip &&
      service.port === port &&
      Object.hasOwn(library, id) &&
      /^Mint [A-Z]{5}$/.test(service.name)
      ? [{ ip, id: id as PlayId, name: service.name }]
      : [];
  });
  return (
    <>
      <Text style={s.label}>NEARBY ROOMS · {tables.length}</Text>
      {tables.map((table) => (
        <View key={table.name} style={s.seat}>
          <View style={{ flex: 2 }}>
            <Text style={s.text}>{library[table.id].title}</Text>
            <Text>{table.name} · 1/2</Text>
          </View>
          <Button primary label="Join" press={() => join(table)} />
        </View>
      ))}
      {!tables.length && (
        <Text style={s.text}>
          {error
            ? "Discovery unavailable. Allow local network access."
            : "Looking for open rooms…"}
        </Text>
      )}
      <Button label="Refresh" press={restart} />
    </>
  );
}
export function Wifi({
  exit,
  motion,
  ...effects
}: ReturnType<typeof useEffects> & { exit: () => void; motion: boolean }) {
  const [poster] = useFonts({
    Anton: require("@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf"),
  });
  const [table, setTable] = useState<Table>(),
    [status, say] = useState(""),
    [link, update] = useState<RoomLink | null>(null),
    [hosting, host] = useState(false);
  const start = useRef<(() => void) | undefined>(undefined);
  function reset() {
    setTable(undefined);
    say("");
    host(false);
    update(null);
    start.current = undefined;
  }
  function back() {
    if (table || hosting) reset();
    else exit();
  }
  useEffect(() => {
    if (link) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  useEffect(() => {
    if (!table) return;
    try {
      return connect(
        table,
        (phase, run) => {
          start.current = run;
          say(phase);
        },
        update,
      );
    } catch {
      say("Connection unavailable. Check local network access.");
    }
  }, [table]);
  useEffect(() => {
    if (!table || status !== "listening") return;
    const Z = require("react-native-zeroconf")
      .default as typeof import("react-native-zeroconf").default;
    const z = new Z();
    let active = true;
    z.on("error", () => {
      if (active) say("Unable to advertise this room.");
    });
    const published = z.publishService({
      type,
      protocol: "tcp",
      port,
      name: table.name,
      txt: { game: table.id },
    });
    published.catch(() => {
      if (active) say("Allow local network access to host.");
    });
    return () => {
      active = false;
      published
        .then((service) => z.unpublishService(service.name))
        .catch(() => {})
        .finally(() => z.removeDeviceListeners());
    };
  }, [table, status]);
  if (link && "subscribe" in link) {
    return (
      <Arcade
        {...effects}
        id={link.id}
        draft={initial}
        exit={exit}
        net={link}
        motion={motion}
      />
    );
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
    <LinearGradient
      colors={[table ? "#cbff4c" : "#62aaff", "#fff"]}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={s.body}>
        <View style={s.row}>
          <Button label={table || hosting ? "Cancel" : "Back"} press={back} />
          <Text style={[s.text, { flex: 2, textAlign: "center" }]}>
            Wi-Fi · Two phones
          </Text>
        </View>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            fontFamily: poster ? "Anton" : undefined,
            fontSize: 58,
            textAlign: "center",
            color: "black",
          }}
        >
          {table
            ? library[table.id].title.toUpperCase()
            : hosting
              ? "PICK A GAME"
              : "PLAY NEARBY"}
        </Text>
        {!hosting && (
          <View
            style={{
              width: 174,
              height: 152,
              alignSelf: "center",
              overflow: "hidden",
              marginTop: -24,
            }}
          >
            <Image
              source={require("../../assets/mascots.png")}
              style={{ width: 348, height: 348, left: -174, top: -196 }}
            />
          </View>
        )}
        {table ? (
          <>
            <View style={s.seat}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>
                  {table.name} · {table.ip ? "GUEST" : "HOST"}
                </Text>
                <Text style={s.text}>
                  {status === "listening"
                    ? "Waiting for a player · 1/2"
                    : status === "ready"
                      ? "Player 2 joined · 2/2"
                      : status === "waiting"
                        ? "Waiting for host to start · 2/2"
                        : status || "Connecting…"}
                </Text>
              </View>
            </View>
            {status === "ready" && (
              <Button
                primary
                label="Start match"
                press={() => {
                  effects.cue("review");
                  start.current?.();
                }}
              />
            )}
          </>
        ) : hosting ? (
          <Library
            draft={initial}
            pick={(id) => {
              host(false);
              setTable({
                id,
                name:
                  "Mint " +
                  Array.from({ length: 5 }, () =>
                    String.fromCharCode(65 + Math.floor(Math.random() * 26)),
                  ).join(""),
              });
            }}
          />
        ) : NativeModules.RNZeroconf ? (
          <>
            <Button primary label="Create room" press={() => host(true)} />
            <Nearby join={setTable} />
            <Text>
              Use the same trusted Wi-Fi or hotspot. Rooms are open to nearby
              players on this network.
            </Text>
          </>
        ) : (
          <Text>Install a new native build to discover rooms.</Text>
        )}
      </ScrollView>
    </LinearGradient>
  );
}
