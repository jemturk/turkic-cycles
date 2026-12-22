import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, G, Path, Polygon } from "react-native-svg";

import { MARK_BODY, MARK_COLORS, MARK_HEAD, MARK_STAR, MARK_STAR_COLOR } from "@/components/AppMark";

// The logo assembling itself: the six people of AppMark's round table arrive one after
// another, clockwise from the top, each sliding in toward the table; then the star
// turns into place in the middle, the whole mark gives a small pop, and the overlay
// fades to reveal the app underneath.
//
// The native splash's image is a transparent PNG (app.json, assets/splash-blank.png)
// on the same background color, so launch starts on a blank screen and the logo
// first appears here, assembling. A real logo there showed the finished mark first,
// then the animation built the same mark again. (Transparent rather than no image:
// Android 12+ shows the app icon when the splash has none.)
const SIZE = 150;
// How far (px) each person starts out from their seat.
const TRAVEL = 34;
// Arrivals overlap: each person starts STAGGER of the way after the one before and
// takes ARRIVE of the whole arrival phase.
const STAGGER = 0.1;
const ARRIVE = 0.5;
const ARRIVAL_MS = 850;

function Person({ index, color, arrival }: { index: number; color: string; arrival: SharedValue<number> }) {
  const angle = ((-90 + index * 60) * Math.PI) / 180;
  const dx = Math.cos(angle) * TRAVEL;
  const dy = Math.sin(angle) * TRAVEL;
  const style = useAnimatedStyle(() => {
    const start = index * STAGGER;
    const linear = interpolate(arrival.value, [start, start + ARRIVE], [0, 1], "clamp");
    const eased = 1 - Math.pow(1 - linear, 3);
    return {
      opacity: Math.min(1, linear * 2),
      transform: [{ translateX: dx * (1 - eased) }, { translateY: dy * (1 - eased) }],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.visible, style]}>
      <Svg width={SIZE} height={SIZE} viewBox="-100 -100 200 200">
        <G transform={`rotate(${index * 60})`} fill={color}>
          <Circle cx={MARK_HEAD.cx} cy={MARK_HEAD.cy} r={MARK_HEAD.r} />
          <Path d={MARK_BODY} />
        </G>
      </Svg>
    </Animated.View>
  );
}

export function AnimatedSplash({ onFinish }: { onFinish: () => void }) {
  const arrival = useSharedValue(0);
  const star = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    arrival.value = withTiming(1, { duration: ARRIVAL_MS, easing: Easing.linear });
    // The star lands as the last person sits down.
    star.value = withDelay(600, withTiming(1, { duration: 420, easing: Easing.out(Easing.back(1.6)) }));
    scale.value = withDelay(
      1020,
      withSequence(
        withTiming(1.06, { duration: 200, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 200, easing: Easing.inOut(Easing.quad) }),
      ),
    );
    opacity.value = withDelay(
      1500,
      withTiming(0, { duration: 280, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) runOnJS(onFinish)();
      }),
    );
    // Runs once on mount; onFinish is a stable setState callback from the caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Opacity only on the full-screen backdrop -- scaling it too (as the logo's
  // "pop" does) shrank the backdrop below full size, briefly exposing the app
  // around its edges.
  const containerStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const starStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, star.value * 3),
    transform: [{ rotate: `${(1 - star.value) * -90}deg` }, { scale: star.value }],
  }));

  return (
    <Animated.View style={[styles.container, containerStyle]} pointerEvents="none">
      <Animated.View style={[styles.logo, styles.visible, logoStyle]}>
        {MARK_COLORS.map((color, k) => (
          <Person key={k} index={k} color={color} arrival={arrival} />
        ))}
        <Animated.View style={[StyleSheet.absoluteFill, starStyle]}>
          <Svg width={SIZE} height={SIZE} viewBox="-100 -100 200 200">
            <Polygon points={MARK_STAR} fill={MARK_STAR_COLOR} />
          </Svg>
        </Animated.View>
        {/* Keeps the logo box its size while every piece is absolutely positioned. */}
        <View style={{ width: SIZE, height: SIZE }} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F6F5F1",
    zIndex: 999,
  },
  logo: {
    width: SIZE,
    height: SIZE,
  },
  // The people start outside the logo's box and slide in; don't clip them.
  visible: {
    overflow: "visible",
  },
});
