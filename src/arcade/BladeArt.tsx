import { memo } from "react";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

function ring(r: number, seed = 0) {
  const points = [];
  for (let j = 0; j < 104; j++) {
    const a = (j * Math.PI) / 52;
    const d =
      r *
      (1 +
        0.012 * Math.sin(a * 6 + seed) +
        0.011 * Math.cos(a * 11) +
        0.012 * Math.sin(a * 3 + seed / 3) +
        0.005 * Math.sin(a * 19 + seed / 4));
    points.push(
      (100 + d * Math.sin(a)).toFixed(1) +
        "," +
        (100 + d * Math.cos(a)).toFixed(1),
    );
  }
  return "M" + points.join("L") + "Z";
}
const bark = ring(94);
const grain = [6, 11, 16, 23, 28, 34, 36, 41, 49, 53, 59, 64, 68, 75, 81].map(
  (n, i) => ring(n, i * 0.65),
);
export const Log = memo(function Log({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <RadialGradient id="honey" cx="46%" cy="40%" r="61%">
          <Stop offset="0" stopColor="#ffda83" />
          <Stop offset="0.58" stopColor="#ffc366" />
          <Stop offset="0.88" stopColor="#f6a142" />
          <Stop offset="1" stopColor="#d26725" />
        </RadialGradient>
        <LinearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#e98c43" />
          <Stop offset="0.48" stopColor="#b14d21" />
          <Stop offset="1" stopColor="#6e2f1a" />
        </LinearGradient>
      </Defs>
      <Path d={bark} fill="url(#rim)" stroke="#4E241A" strokeWidth="5" />
      {Array.from({ length: 38 }, (_, i) => (
        <G key={i} transform={`rotate(${(i * 360) / 38} 100 100)`}>
          <Path
            d={i % 3 === 0 ? "M96 6l7 12 2-1-4-12Z" : "M97 6l2 10 5 1-2-10Z"}
            fill={i % 4 ? "#602716" : "#ffb04a"}
            opacity=".7"
          />
          <Path d="M94 7l2 4" stroke="#ffb15e" strokeWidth="1" />
        </G>
      ))}
      <Path d={ring(86)} fill="url(#honey)" stroke="#ffd876" strokeWidth="4" />
      {grain.map((d, i) => (
        <G key={i}>
          <Path
            d={d}
            fill="none"
            stroke="#ffec9d"
            strokeWidth="1.5"
            transform="translate(-.7 -1.4)"
            opacity=".62"
          />
          <Path
            d={d}
            fill="none"
            stroke="#b35624"
            strokeWidth={i % 3 === 0 ? 2.5 : 1.25}
            opacity={i % 4 === 0 ? 0.51 : 0.32}
          />
        </G>
      ))}
      <Path
        d="M58 23L71 48 66 44 79 65 63 42 67 43 53 24 M183 81L165 83 157 90 141 91 159 87 162 82 185 77 M34 159L52 144 52 139 71 129 54 141 56 144 39 162 M115 185L112 159 118 151 115 161 120 185"
        fill="#763216"
        opacity=".65"
      />
      <G transform="rotate(-32 137 143)">
        <Ellipse
          cx={137}
          cy={143}
          rx={7}
          ry={4}
          fill="#d17736"
          stroke="#ffde8a"
          strokeWidth="2"
        />
        <Ellipse cx={137} cy={143} rx={3} ry={2} fill="#713315" />
      </G>
      <Path
        d="M77 87Q93 64 119 75 M50 85Q41 127 81 147 M108 27Q146 29 164 61"
        fill="none"
        stroke="#fff1a5"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".45"
      />
    </Svg>
  );
});

export const Knife = memo(function Knife({
  height,
  stuck = false,
}: {
  height: number;
  stuck?: boolean;
}) {
  // By design 80 units high, 26 units wide, bevel stops at the guard.
  return (
    <Svg width={height * 0.325} height={height} viewBox="0 0 26 80">
      <Defs>
        <LinearGradient id="steel" x1="0%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0" stopColor="#f6ffff" />
          <Stop offset="0.51" stopColor="#7eb9cf" />
          <Stop offset="0.56" stopColor="#ffffff" />
          <Stop offset="0.9" stopColor="#9dd4eb" />
          <Stop offset="1" stopColor="#42789d" />
        </LinearGradient>
        <LinearGradient id="grip">
          <Stop offset="0" stopColor="#a5351d" />
          <Stop offset="0.48" stopColor="#ff9542" />
          <Stop offset="1" stopColor="#ca3619" />
        </LinearGradient>
      </Defs>
      <Path
        d={stuck ? "M5 17H21V45H5Z" : "M13 2Q22 15 21 29V45H5V29Q4 15 13 2Z"}
        fill="url(#steel)"
        stroke="#143449"
        strokeWidth="1.8"
      />
      <Path
        d={stuck ? "M7 18H12V42H7Z" : "M13 4Q7 15 7 29V43H12Z"}
        fill="#f7ffff"
      />
      <Path
        d={stuck ? "M17 17H20V43H16Z" : "M15 10Q21 23 20 42H16Z"}
        fill="#4b82a2"
      />
      <Path
        d="M8 45L6 73H20L18 45Z"
        fill="url(#grip)"
        stroke="#552723"
        strokeWidth="2"
      />
      {[0, 1, 2, 3].map((i) => (
        <Path
          key={i}
          d={`M7 ${52 + i * 5}l12 3`}
          stroke="#922c16"
          strokeWidth="1.8"
        />
      ))}
      <Rect
        x={1}
        y={42}
        width={24}
        height={6}
        rx={2.5}
        fill="#ffb634"
        stroke="#743517"
        strokeWidth={1.5}
      />
      <Path d="M4 44H20" stroke="#fff2a7" strokeWidth="2" />
      <Rect
        x={4}
        y={71}
        width={18}
        height={7}
        rx={2}
        fill="#afdef8"
        stroke="#18334c"
        strokeWidth={2}
      />
      <Path d="M6 73H17" stroke="white" strokeWidth={2} />
    </Svg>
  );
});

export const Apple = memo(function Apple({
  size,
  half = false,
}: {
  size: number;
  half?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <RadialGradient id="skin" cx="38%" cy="30%" r="68%">
          <Stop offset="0.07" stopColor="#ff8661" />
          <Stop offset="0.64" stopColor="#ff372b" />
          <Stop offset="1" stopColor="#bd1235" />
        </RadialGradient>
      </Defs>
      <Path d="M24 15Q21 5 17 4" stroke="#692815" strokeWidth="4" fill="none" />
      <Path
        d="M24 12Q27 1 43 3Q39 15 24 12Z"
        fill="#87de42"
        stroke="#247835"
        strokeWidth="1.5"
      />
      <Path
        d="M24 14C-2 0 -3 46 16 45L24 43C43 51 52 17 37 12Q32 9 24 14Z"
        fill="url(#skin)"
        stroke="#731b1f"
        strokeWidth={2.5}
      />
      {half ? (
        <G>
          <Ellipse cx={24} cy={28} rx={14} ry={13} fill="#fff6bc" />
          <Path
            d="M20 31l3-7Q14 27 20 31M28 31l-3-7Q34 27 28 31"
            fill="#593927"
          />
        </G>
      ) : (
        <Path
          d="M10 24Q10 17 17 17"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity=".85"
        />
      )}
    </Svg>
  );
});

export const Backdrop = memo(function Backdrop() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 360 600"
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="40%" r="68%">
          <Stop offset="0" stopColor="#168386" />
          <Stop offset="0.68" stopColor="#084d55" />
          <Stop offset="1" stopColor="#032d36" />
        </RadialGradient>
      </Defs>
      <Rect width={360} height={600} fill="url(#glow)" />
      {Array.from({ length: 16 }, (_, i) => (
        <Path
          key={i}
          d="M180 240L146 -210H233Z"
          fill="#a2ecd7"
          opacity=".035"
          transform={`rotate(${i * 22.5} 180 240)`}
        />
      ))}
      {Array.from({ length: 37 }, (_, i) => (
        <Circle
          key={i}
          cx={(i * 67) % 358}
          cy={(i * i * 43) % 600}
          r={i % 4 === 0 ? 2 : 1}
          fill="#afffff"
          opacity=".24"
        />
      ))}
    </Svg>
  );
});
