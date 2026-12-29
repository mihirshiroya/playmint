import { memo } from "react";
import { View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import { kind, side } from "../games/chess";

// All six silhouettes sit on the same turned base, in a 64-unit square.
const bodies = [
  "M18 48Q26 42 26 31H23Q20 30 22 27L25 25A10 10 0 1 1 39 25L42 27Q44 30 41 31H38Q38 42 46 48Z",
  "M17 48Q30 41 31 28L20 35Q15 38 11 32L9 28L21 14L20 6L28 11L34 6L36 12Q53 20 49 48Z",
  "M16 48Q26 43 26 35Q15 26 24 16L32 7L40 16Q49 26 38 35Q38 43 48 48Z",
  "M16 48L21 41V26L15 21V10H23V16H28V10H36V16H41V10H49V21L43 26V41L48 48Z",
  "M16 48L20 39L12 16L24 26L22 10L32 24L42 10L40 26L52 16L44 39L48 48Z",
  "M16 48L21 39Q8 24 17 19Q23 15 32 24Q41 15 47 19Q56 24 43 39L48 48Z",
];
const details = [
  "M24 31H40M30 14Q26 15 26 20",
  "M36 17Q48 29 40 43M13 28L16 27M24 33L32 26",
  "M21 34H43M27 39H37M37 14L30 23",
  "M17 21H47M22 26H42M22 41H42",
  "M20 37Q32 32 44 37M21 41H43",
  "M21 39Q32 34 43 39M32 24V33M25 26L27 31M39 26L37 31",
];
export const ChessPiece = memo(function ChessPiece({
  code,
  size,
}: {
  code: number;
  size: number;
}) {
  const white = side(code) === 1;
  const k = kind(code);
  const edge = "#121F2B",
    trim = white ? "#614731" : "#F0CD88";
  return (
    <Svg pointerEvents="none" width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="polish" x1="0%" y1="0%" x2="100%" y2="55%">
          <Stop offset="0" stopColor={white ? "#FFEBBD" : "#384A5C"} />
          <Stop offset="0.4" stopColor={white ? "#FFFFFF" : "#304558"} />
          <Stop offset="1" stopColor={white ? "#E0C99F" : "#0B1322"} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={32} cy={57} rx={24} ry={4} fill="#0A1C2860" />
      <G
        fill="url(#polish)"
        stroke={edge}
        strokeWidth={2.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {k === 5 && (
          <Path
            d="M29 24V15H24V10H29V5H35V10H40V15H35V24Z"
            fill={white ? "#FFE5A3" : "#F2BE60"}
          />
        )}
        <Path d={bodies[k]} />
        {k === 4 &&
          [
            [12, 16],
            [22, 10],
            [42, 10],
            [52, 16],
          ].map(([x, y]) => (
            <Circle
              key={x}
              cx={x}
              cy={y}
              r={3}
              strokeWidth={2}
              fill="#FFCB67"
            />
          ))}
        {k === 1 && (
          <Circle cx={24} cy={20} r={2.4} fill={trim} stroke="none" />
        )}
        <Path d={details[k]} stroke={trim} strokeWidth={2.15} fill="none" />
        <Path d="M17 47H47L52 54Q53 57 50 57H14Q11 57 12 54Z" />
        <Path d="M18 52H46" stroke={trim} strokeWidth={2} />
      </G>
    </Svg>
  );
});
export function ChessIcon() {
  return (
    <View
      pointerEvents="none"
      style={{ width: 92, height: 92, backgroundColor: "#3F826B" }}
    >
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
        <View
          key={n}
          style={{
            position: "absolute",
            width: 31,
            height: 31,
            top: Math.floor(n / 3) * 31,
            left: (n % 3) * 31,
            backgroundColor: n % 2 ? "#FFF1CF" : "#4C9578",
          }}
        />
      ))}
      <View style={{ position: "absolute", right: -3, top: 3 }}>
        <ChessPiece code={12} size={66} />
      </View>
      <View style={{ position: "absolute", bottom: 1, left: -3 }}>
        <ChessPiece code={2} size={70} />
      </View>
    </View>
  );
}
