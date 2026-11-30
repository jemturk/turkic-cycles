import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import { Avatar } from "@/components/Avatar";
import { CIRCLE_TOPIC_COLORS, CIRCLE_TOPIC_ICONS, type CircleTopic } from "@/constants/circles";

// manrope-blue's building blocks, from the Figma "New identity & components" frame:
// a slim back header on the page itself, big tight headlines, Citron chips, a hero
// band (members' faces on the circle's colour -- circles and events have no photos),
// small-caps section labels and the bottom action bar.

// The Bosphorus emerald primary (icons/glyphs drawn in code, where a Tailwind class
// can't reach). Kept in step with primary-500 in tailwind.config.js.
export const PRIMARY = "#0D7A52";

// A small back link with the screen's name ("< Your circles") and icons on the right,
// on the Paper page with no band or shadow.
export function BackHeader({ label, right, onBack }: { label?: string; right?: ReactNode; onBack?: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const dark = colorScheme === "dark";
  return (
    <View
      style={{ paddingTop: insets.top > 0 ? insets.top : 6, backgroundColor: dark ? "#121216" : "#F6F5F1" }}
      className="px-4 pb-1.5"
    >
      <View className="min-h-[44px] flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          hitSlop={8}
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/(app)/circles")))}
          className="-ml-1 h-10 flex-row items-center gap-2 pr-2"
        >
          <Ionicons name="chevron-back" size={24} color={dark ? "#F3F3F5" : "#202126"} />
          {label ? <Text className="text-base font-semibold text-ink-900 dark:text-ink-50">{label}</Text> : null}
        </Pressable>
        <View className="flex-1" />
        {right ? <View className="flex-row items-center gap-4">{right}</View> : null}
      </View>
    </View>
  );
}

// An icon button for BackHeader's right side.
export function HeaderIcon({
  name,
  label,
  onPress,
  color,
}: {
  name: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  const { colorScheme } = useColorScheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress}>
      <Ionicons name={name} size={23} color={color ?? (colorScheme === "dark" ? "#F3F3F5" : "#202126")} />
    </Pressable>
  );
}

// The big headline: "Good people. Great plans.", "Sketch Walk".
export function Headline({ children, size = "lg" }: { children: ReactNode; size?: "lg" | "md" }) {
  return (
    <Text
      accessibilityRole="header"
      className={`font-display text-ink-900 dark:text-ink-50 ${size === "lg" ? "text-[34px] leading-[38px]" : "text-[28px] leading-[32px]"}`}
    >
      {children}
    </Text>
  );
}

// A small Citron label: "CULTURE & COMMUNITY", "You both speak Turkish", "ID verified".
export function CitronChip({ label, caps, icon }: { label: string; caps?: boolean; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View className="flex-row items-center gap-1 self-start rounded-full bg-citron-300 px-3 py-1">
      {icon ? <Ionicons name={icon} size={13} color="#202126" /> : null}
      <Text className={`font-bold text-ink-900 ${caps ? "text-[10px] uppercase tracking-wider" : "text-xs"}`}>{label}</Text>
    </View>
  );
}

// "OPEN TO", "LANGUAGES".
export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-300">{children}</Text>
  );
}

// "Make a little time." with an optional "See all" on the right.
export function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View className="flex-row items-end justify-between">
      <Text accessibilityRole="header" className="font-display text-[22px] leading-[28px] text-ink-900 dark:text-ink-50">
        {title}
      </Text>
      {action && onAction ? (
        <Pressable hitSlop={8} onPress={onAction}>
          <Text className="text-sm font-bold text-primary-500 dark:text-primary-400">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type Face = { userId: string; avatarUrl: string | null; displayName: string };

// The hero band at the top of a circle or event (and the circle cards on Circles): the
// circle's colour with a few of its people's faces, its topic icon large and faint
// behind them, and a Citron chip in the corner.
export function Hero({
  topic,
  faces,
  chip,
  height = 170,
}: {
  topic: string | null | undefined;
  faces: Face[] | undefined;
  chip?: string;
  height?: number;
}) {
  const colors = CIRCLE_TOPIC_COLORS[topic as CircleTopic] ?? { bg: "bg-primary-100", fg: PRIMARY };
  const icon = CIRCLE_TOPIC_ICONS[topic as CircleTopic] ?? "people-outline";
  const shown = (faces ?? []).slice(0, 5);
  const size = Math.round(height * 0.44);
  return (
    <View className={`overflow-hidden rounded-[24px] ${colors.bg} dark:bg-ink-800`} style={{ height }}>
      <View className="absolute" style={{ right: -height * 0.12, bottom: -height * 0.2, opacity: 0.16 }}>
        <Ionicons name={icon} size={height * 0.95} color={colors.fg} />
      </View>
      <View className="flex-1 flex-row items-center justify-center" style={{ paddingTop: chip ? 18 : 0 }}>
        {shown.map((face, i) => (
          <View
            key={face.userId}
            className="rounded-full border-[3px] border-white dark:border-ink-800"
            style={{ marginLeft: i === 0 ? 0 : -size * 0.28, zIndex: 10 - Math.abs(i - (shown.length - 1) / 2) }}
          >
            <Avatar uri={face.avatarUrl} name={face.displayName} size={size} />
          </View>
        ))}
        {shown.length === 0 ? <Ionicons name={icon} size={size} color={colors.fg} /> : null}
      </View>
      {chip ? (
        <View className="absolute left-4 top-4">
          <CitronChip label={chip} caps />
        </View>
      ) : null}
    </View>
  );
}

// A date tile: "DEC / 3" in Cobalt on Lilac.
export function DateTile({ month, day, size = "md" }: { month: string; day: string; size?: "md" | "sm" }) {
  const box = size === "md" ? "h-[60px] w-[56px]" : "h-12 w-12";
  return (
    <View className={`${box} items-center justify-center rounded-2xl bg-primary-100 dark:bg-ink-700`}>
      <Text className="text-[10px] font-bold uppercase tracking-wider text-primary-500 dark:text-primary-400">{month}</Text>
      <Text className={`${size === "md" ? "text-[24px] leading-[28px]" : "text-[18px] leading-[22px]"} font-display text-primary-500 dark:text-primary-400`}>
        {day}
      </Text>
    </View>
  );
}

// The bar at the foot of a profile or Discover card: a Lilac square (save) and the
// wide Cobalt button.
export function ActionBar({ children }: { children: ReactNode }) {
  return <View className="flex-row gap-3">{children}</View>;
}

export function PrimaryButton({ label, onPress, disabled, flex }: { label: string; onPress: () => void; disabled?: boolean; flex?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      className={`h-14 items-center justify-center rounded-2xl bg-primary-500 px-6 web:hover:bg-primary-600 ${flex ? "flex-1" : ""} ${disabled ? "opacity-50" : ""}`}
    >
      <Text className="text-base font-bold text-white">{label}</Text>
    </Pressable>
  );
}

export function SquareButton({
  icon,
  label,
  onPress,
  active,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`h-14 w-14 items-center justify-center rounded-2xl ${active ? "bg-primary-500" : "bg-primary-100 dark:bg-ink-800"}`}
    >
      <Ionicons name={icon} size={22} color={active ? "#FFFFFF" : PRIMARY} />
    </Pressable>
  );
}

// A white pill tag (profile's Open to / Languages / Interests).
export function Tag({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-white px-4 py-2 dark:bg-ink-800">
      <Text className="text-[13px] font-semibold text-ink-900 dark:text-ink-50">{label}</Text>
    </View>
  );
}
