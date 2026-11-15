import { useColorScheme } from "nativewind";
import Svg, { Circle, G, Path, Polygon } from "react-native-svg";

// The app's logo mark, the "round table": six people sitting around a round table
// (the inner edges of their bodies are arcs of one circle), with the eight-pointed
// star in the middle -- a geometric motif common across Turkic/Central Asian
// ornament, not a literal cultural symbol.
//
// The same geometry, in a 200-unit box centred on 0,0, is in
// scripts/render_logo.mjs, which renders every logo image (app icons, favicon,
// notification icon, email logo, Play icon), and in AnimatedSplash.tsx. Change all
// three together, then run: node scripts/render_logo.mjs
export const MARK_COLORS = ["#14524F", "#E2582B", "#2A9D8F", "#F0B23E", "#14524F", "#E2582B"]; // clockwise from the top
export const MARK_STAR_COLOR = "#E2582B";
export const MARK_HEAD = { cx: 0, cy: -86, r: 12 };
// A body: the inner edge is an arc of the table (radius 44), the outer a dome.
export const MARK_BODY = "M -19.29 -39.55 A 44 44 0 0 1 19.29 -39.55 A 19.29 28 0 0 0 -19.29 -39.55 Z";
export const MARK_STAR =
  "0,-26 4.18,-10.09 18.38,-18.38 10.09,-4.18 26,0 10.09,4.18 18.38,18.38 4.18,10.09 " +
  "0,26 -4.18,10.09 -18.38,18.38 -10.09,4.18 -26,0 -10.09,-4.18 -18.38,-18.38 -4.18,-10.09";

// On a dark ground (the dark teal of the website footer): the dark teal people turn
// cream and the others lighten, as on the dark app-icon mockups.
const ON_DARK: Record<string, string> = { "#14524F": "#FBF7EE", "#E2582B": "#F07A4E", "#2A9D8F": "#5CC5B5" };

// onDark: always the light version (the footer's band); left out, it follows the app's
// dark mode, where the dark teal people would disappear into the dark page.
export function AppMark({ size = 80, onDark }: { size?: number; onDark?: boolean }) {
  const { colorScheme } = useColorScheme();
  const light = onDark ?? colorScheme === "dark";
  const colors = light ? MARK_COLORS.map((c) => ON_DARK[c] ?? c) : MARK_COLORS;
  const star = light ? ON_DARK[MARK_STAR_COLOR] : MARK_STAR_COLOR;
  return (
    <Svg width={size} height={size} viewBox="-100 -100 200 200">
      {colors.map((color, k) => (
        <G key={k} transform={`rotate(${k * 60})`} fill={color}>
          <Circle cx={MARK_HEAD.cx} cy={MARK_HEAD.cy} r={MARK_HEAD.r} />
          <Path d={MARK_BODY} />
        </G>
      ))}
      <Polygon points={MARK_STAR} fill={star} />
    </Svg>
  );
}
