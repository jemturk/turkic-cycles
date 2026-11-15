import type { ColorValue } from "react-native";
import Svg, { Circle } from "react-native-svg";

// The Circles section's icon in the desktop sidebar, where the full-colour logo
// (AppMark) already sits right above it: the logo's round table drawn like the
// sidebar's other icons -- six seats (dots) around an outlined table, the table
// filled in when the section is selected.
const SEATS = Array.from({ length: 6 }, (_, k) => {
  const a = ((-90 + k * 60) * Math.PI) / 180;
  return { cx: 12 + 8.6 * Math.cos(a), cy: 12 + 8.6 * Math.sin(a) };
});

export function CirclesIcon({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Circle
        cx={12}
        cy={12}
        r={4.4}
        stroke={color}
        strokeWidth={1.6}
        fill={focused ? color : "none"}
        fillOpacity={focused ? 0.55 : 0}
      />
      {SEATS.map((seat, k) => (
        <Circle key={k} cx={seat.cx} cy={seat.cy} r={2} fill={color} />
      ))}
    </Svg>
  );
}
