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

type Size = { size: number };
type Fighter = { color: string; pose: "idle" | "push" | "dizzy" | "win" };
const ink = "#231827";
const hair = "#201F35";
const sand = "#F3BB60";

// A 440-unit playing surface on a 500-unit mat. The rope's outside edge
// coincides with the boundary used for ring-outs.
export const Ring = memo(function Ring({ size }: Size) {
  return (
    <Svg width={size} height={size} viewBox="0 0 500 500" pointerEvents="none">
      <Defs>
        <LinearGradient id="rope" x1="0%" y1="0%" x2="30%" y2="100%">
          <Stop offset="0" stopColor="#E7ECFF" />
          <Stop offset="0.43" stopColor="#B3BFFF" />
          <Stop offset="1" stopColor="#8691E6" />
        </LinearGradient>
        <RadialGradient id="dohyo" cx="50%" cy="44%" rx="57%" ry="57%">
          <Stop offset="0" stopColor="#CED5FF" />
          <Stop offset="0.69" stopColor="#A5B4F1" />
          <Stop offset="0.95" stopColor="#8589DD" />
          <Stop offset="1" stopColor="#7275CC" />
        </RadialGradient>
      </Defs>
      <Rect width="500" height="500" fill={sand} />
      <G fill="none" strokeWidth="17" opacity=".56">
        <Circle
          cx="250"
          cy="250"
          r="242"
          stroke="#E09B3D"
          strokeDasharray="48 15.36"
        />
        <Circle
          cx="250"
          cy="250"
          r="278"
          stroke="#FFDB88"
          strokeDasharray="45 9.59"
        />
        <Circle
          cx="250"
          cy="250"
          r="305"
          stroke="#E29C3E"
          strokeDasharray="56 23.85"
        />
        <Circle
          cx="250"
          cy="250"
          r="333"
          stroke="#FFDB88"
          strokeDasharray="50 15.38"
        />
      </G>
      <Circle cx="250" cy="257" r="222" fill="#BA672C" opacity=".52" />
      <Circle cx="250" cy="253" r="220" fill="#413B70" />
      <Circle
        cx="250"
        cy="250"
        r="218.5"
        fill="url(#rope)"
        stroke="#353461"
        strokeWidth="3"
      />
      <Circle
        cx="250"
        cy="250"
        r="213"
        stroke="#E7ECFF"
        strokeWidth="2"
        fill="#6D72C2"
      />
      <Circle
        cx="250"
        cy="250"
        r="201"
        stroke="#55589E"
        strokeWidth="16"
        fill="none"
      />
      <Circle
        cx="250"
        cy="249"
        r="201"
        stroke="url(#rope)"
        strokeWidth="12"
        strokeDasharray="34 5.466"
        fill="none"
      />
      <Circle
        cx="250"
        cy="250"
        r="190"
        stroke="#4A4C95"
        strokeWidth="3"
        fill="url(#dohyo)"
      />
      <G fill="none" stroke="#E5E9FF" opacity=".46">
        <Circle cx="250" cy="250" r="182" strokeWidth="2" />
        <Circle
          cx="250"
          cy="250"
          r="175"
          strokeWidth="3"
          strokeDasharray="0.2 16.98"
          strokeLinecap="round"
        />
      </G>
      <G fill="#5B61B7" opacity=".14">
        <Path d="M90 256Q76 172 151 126Q92 177 90 256M410 230Q424 328 325 392Q412 325 410 230M144 368Q210 435 296 404Q210 426 144 368" />
        <Circle cx="250" cy="250" r="19" />
        <Circle
          cx="250"
          cy="250"
          r="29"
          stroke="#5B61B7"
          strokeWidth="5"
          fill="none"
          strokeDasharray="2.85 8.54"
        />
      </G>
      <Path
        d="M210 224V276M290 224V276"
        strokeWidth="6"
        strokeLinecap="round"
        stroke="#FFF9EA"
        opacity=".8"
      />
    </Svg>
  );
});

function Face({ pose }: Pick<Fighter, "pose">) {
  if (pose === "dizzy")
    return (
      <Path
        d="M46 53C41 55 46 63 51 58C57 53 49 45 44 50Q41 54 48 55M74 53C79 55 74 63 69 58C63 53 71 45 76 50Q79 54 72 55M56 68Q60 63 65 68"
        fill="none"
        stroke={ink}
        strokeWidth="2.5"
      />
    );
  if (pose === "win")
    return (
      <>
        <Path
          d="M42 56Q48 46 54 56M66 56Q72 46 78 56"
          fill="none"
          stroke={ink}
          strokeWidth="3.5"
        />
        <Path
          d="M50 62H70Q69 73 60 73T50 62Z"
          fill="#8D2531"
          stroke={ink}
          strokeWidth="2.5"
        />
        <Path d="M55 69Q60 65 65 69Q60 75 55 69" fill="#FF6871" />
      </>
    );
  return (
    <>
      <Path
        d="M44 52Q48 64 55 54M65 54Q72 64 76 52"
        fill="white"
        stroke={ink}
        strokeWidth="1.7"
      />
      <Path
        d="M52 54V56M68 54V56M42 48L56 54M78 48L64 54"
        stroke={ink}
        strokeWidth="4"
      />
      {pose === "push" ? (
        <>
          <Path
            d="M50 67C51 56 69 56 70 67Q69 74 60 73Q51 74 50 67Z"
            fill="#661D2F"
            stroke={ink}
            strokeWidth="2.4"
          />
          <Path d="M54 69Q60 64 66 69Q60 74 54 69" fill="#FF6467" />
        </>
      ) : (
        <Path d="M53 68Q60 60 67 68" stroke={ink} strokeWidth="3" fill="none" />
      )}
    </>
  );
}

// Draw one shoulder/forearm in the wrestler's local frame, mirrored for
// the other side. Hands open up during a thrust.
function Arm({ pose }: Pick<Fighter, "pose">) {
  const placement = {
    idle: "translate(27 56) rotate(8) scale(1 0.84)",
    push: "translate(27 56) rotate(-14)",
    win: "translate(36 56) rotate(150) scale(1 0.88)",
    dizzy: "translate(41 50) rotate(47) scale(1 0.79)",
  }[pose];
  return (
    <G transform={`${placement} translate(-27 -56)`}>
      <Path
        d="M36 50C26 39 13 46 14 60C10 73 13 88 18 97L34 95C38 83 42 62 36 50Z"
        stroke={ink}
        strokeWidth="3"
        fill="url(#skin)"
      />
      <Path d="M36 57Q27 81 17 83L18 92L34 93Z" fill="#C36349" opacity=".52" />
      <Path
        d="M13 83L36 80L35 90L15 94Z"
        fill="#FAF0DC"
        stroke={ink}
        strokeWidth="2.5"
      />
      <Path d="M16 88L33 84" stroke="#B5A8A5" strokeWidth="2" />
      {pose === "push" ? (
        <>
          <Path
            d="M16 94C13 99 10 109 15 111Q16 116 21 114Q24 118 28 114Q37 116 35 104C44 106 42 97 34 91Q23 89 16 94Z"
            fill="url(#skin)"
            stroke={ink}
            strokeWidth="3"
          />
          <Path
            d="M17 105L16 111M22 105L21 113M28 105V113M34 104L32 100"
            stroke="#9B4D3C"
            strokeWidth="2"
          />
        </>
      ) : (
        <>
          <Path
            d="M16 94Q12 101 16 106Q18 110 22 109Q26 113 29 109Q36 111 37 104Q43 94 34 90Z"
            fill="url(#skin)"
            stroke={ink}
            strokeWidth="3"
          />
          <Path
            d="M37 101Q23 102 29 95L34 93M22 104V108M29 105V108"
            stroke="#9B4D3C"
            strokeWidth="2"
            fill="none"
          />
        </>
      )}
    </G>
  );
}

function Champion({ color, pose }: Fighter) {
  const warm = color === "#FF6757";
  return (
    <G strokeLinecap="round" strokeLinejoin="round">
      <Defs>
        <LinearGradient id="skin" x1="0%" x2="25%" y1="0%" y2="100%">
          <Stop offset="0" stopColor={warm ? "#FFC087" : "#FFDBAB"} />
          <Stop offset="0.62" stopColor={warm ? "#FA9968" : "#FFBD8F"} />
          <Stop offset="1" stopColor={warm ? "#BB563D" : "#DA7958"} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="60" cy="60" rx="43" ry="43" fill="#1E163F" opacity=".21" />
      <Path
        d="M48 31Q36 12 22 22Q12 32 24 44L37 48M72 31Q84 12 98 22Q108 32 96 44L83 48"
        fill="url(#skin)"
        stroke={ink}
        strokeWidth="3"
      />
      <Circle
        cx="60"
        cy="60"
        r="39.5"
        fill="url(#skin)"
        stroke={ink}
        strokeWidth="3.5"
      />
      <Path
        d="M22 65Q63 90 98 65Q97 83 85 90L71 96L68 99Q60 103 52 99L49 96Q23 88 22 65Z"
        fill={color}
        stroke={ink}
        strokeWidth="3.2"
      />
      <Path d="M31 80Q59 94 89 80Q60 113 31 80Z" fill={ink} opacity=".24" />
      <Path
        d="M37 78Q59 88 83 78M60 88V97"
        stroke="#FFFEF2"
        strokeWidth="3"
        opacity=".6"
        fill="none"
      />
      <Arm pose={pose} />
      <G transform="translate(120 0) scale(-1 1)">
        <Arm pose={pose} />
      </G>
      <Ellipse cx="60" cy="55" rx="29" ry="26" fill="#65273B" opacity=".34" />
      <G
        transform={
          pose === "dizzy"
            ? "rotate(-13 60 50)"
            : pose === "push"
              ? "translate(0 4)"
              : undefined
        }
      >
        <Path
          d="M36 43Q24 40 28 53Q29 58 35 58Q40 77 60 77Q80 77 85 58Q91 58 92 53Q96 40 84 43Q80 23 60 24T36 43Z"
          fill="url(#skin)"
          stroke={ink}
          strokeWidth="3"
        />
        <Path
          d="M35 50C27 25 43 17 60 17Q93 18 85 50L79 40Q65 43 60 38Q55 43 41 40Z"
          fill={hair}
          stroke={ink}
          strokeWidth="3"
        />
        <Path
          d="M36 32Q60 25 84 32L84 41Q60 35 36 41Z"
          fill={color}
          stroke={ink}
          strokeWidth="2.4"
        />
        <Path
          d="M41 34Q60 30 71 33"
          stroke="white"
          strokeWidth="2.5"
          opacity=".68"
          fill="none"
        />
        <Path
          d="M55 24L48 12Q50 6 58 7L62 10L65 7Q72 7 74 12L65 24Z"
          stroke={ink}
          strokeWidth="3"
          fill={hair}
        />
        <Path
          d="M54 11L57 17M68 11L65 17M39 27L48 23"
          stroke="#555070"
          strokeWidth="3"
        />
        <Path d="M54 22H66" stroke={color} strokeWidth="4" />
        <Path
          d="M41 61H45M75 61H79"
          stroke="#E86052"
          strokeWidth="6"
          opacity=".72"
        />
        <Face pose={pose} />
      </G>
    </G>
  );
}

export const Wrestler = memo(function Wrestler({
  size,
  ...fighter
}: Size & Fighter) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" pointerEvents="none">
      <G transform="rotate(-90 60 60)">
        <Champion {...fighter} />
      </G>
    </Svg>
  );
});

export const SumoIcon = memo(function SumoIcon({ size }: Size) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" pointerEvents="none">
      <Rect width={120} height={120} fill="#FFB849" />
      <Circle
        cx={60}
        cy={66}
        r={55}
        stroke="#FFF9AB"
        strokeWidth={5}
        strokeDasharray="15 3"
        fill="#817CEC"
      />
      <Path
        d="M0 20L35 39L0 32M120 20L85 39L120 32M0 93L28 84L0 112M120 93L92 84L120 112"
        fill="#FFF6AA"
      />
      <G transform="translate(1 2) rotate(-6 60 60)">
        <Champion color="#46F69A" pose="idle" />
      </G>
    </Svg>
  );
});

export const BladeIcon = memo(function BladeIcon({ size }: Size) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      pointerEvents="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Rect width="120" height="120" fill="#095665" />
      <Circle cx="52" cy="51" r="55" fill="#17747B" />
      <Circle
        cx="47"
        cy="48"
        r="41"
        fill="#91422C"
        stroke={ink}
        strokeWidth="4"
      />
      <Circle
        cx="47"
        cy="45"
        r="39"
        stroke="#BE5B2E"
        strokeWidth="4"
        fill="#FFE599"
      />
      <Path
        d="M40 13C81 7 91 72 52 76S0 24 42 21S78 64 49 66S19 32 43 31S66 55 49 56S34 41 45 42M47 7L43 16L48 23M9 48L19 43L24 45"
        fill="none"
        stroke="#E89741"
        strokeWidth="4"
      />
      <Path d="M98 23Q96 10 87 9" stroke={ink} strokeWidth="4" fill="none" />
      <Path
        d="M98 19Q99 4 114 7Q112 20 98 19Z"
        stroke={ink}
        strokeWidth="2"
        fill="#BBF440"
      />
      <Path
        d="M98 20Q79 11 78 32C79 42 86 55 97 49Q108 54 114 36Q118 13 98 20Z"
        fill="#FF4648"
        stroke={ink}
        strokeWidth="3"
      />
      <Path d="M84 30L88 25" stroke="#FFF0C8" strokeWidth="4" />
      <G transform="rotate(-43 70 71)">
        <Path
          d="M70 23L82 51L79 73H61L58 51Z"
          fill="#E7FFFF"
          stroke={ink}
          strokeWidth="3"
        />
        <Path d="M70 29L78 51L76 71H70Z" fill="#6EA4CA" />
        <Rect
          x="61"
          y="74"
          width="18"
          height="38"
          rx="4"
          fill="#FF673B"
          stroke={ink}
          strokeWidth="3.5"
        />
        <Path
          d="M64 87L76 82M64 96L76 91M64 105L76 100"
          stroke="#982D29"
          strokeWidth="4"
        />
        <Path
          d="M54 70H86V79H54ZM58 109H82V117H58Z"
          fill="#FFCC40"
          stroke={ink}
          strokeWidth="3"
        />
      </G>
      <Path
        d="M13 94L24 89L26 77L31 89L42 91L30 96L28 109L23 97Z"
        fill="#FFFDB3"
      />
    </Svg>
  );
});
