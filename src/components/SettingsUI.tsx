import { Children, type ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import { FormScrollView } from "@/components/FormScrollView";
import { useWideLayout } from "@/hooks/useWideLayout";
import { goUp } from "@/lib/goUp";
import { CARD_SHADOW } from "@/theme/surfaces";
import { SubPageSkeleton } from "@/components/Skeleton";
import { FadeIn } from "@/components/FadeIn";

type IconName = keyof typeof Ionicons.glyphMap;

// The building blocks of the Settings sub-pages (Account, Verification, Safety
// Center, ...), so they share the Settings screen's look: a round back button and a
// large title, white cards, and grouped lists of rows with pale-coral icon tiles.

// A whole sub-page. `form` uses FormScrollView, which keeps the focused field above
// the keyboard. On desktop web the content keeps to a readable width, left-aligned
// with the other screens. The back button goes up to `parent` (goUp), Settings by
// default; null goes back to the previous screen instead (Report).
export function SubPage({
  title,
  headline,
  subtitle,
  form = false,
  parent = "/(app)/settings",
  loading,
  skeleton,
  children,
}: {
  title: string;
  /** manrope-blue: a big headline under the back link, which then shows `title`
   *  small ("< Safety center", then "Go out. Feel at ease."). */
  headline?: string;
  subtitle?: string;
  form?: boolean;
  parent?: Href | null;
  /** While true, placeholder shapes (`skeleton`, else a card and a group) stand in for
   * the content, which then eases in. Leave unset for a page with nothing to load. */
  loading?: boolean;
  skeleton?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const wide = useWideLayout();
  const Scroll = form ? FormScrollView : ScrollView;
  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950">
      <Scroll
        className="flex-1"
        contentContainerClassName={wide ? "px-20 pb-12 pt-9" : "px-5 pb-10 pt-2"}
        showsVerticalScrollIndicator={!wide}
      >
        <View className={wide ? "max-w-[720px] gap-5" : "gap-4"}>
          <View className="gap-2">
            <Pressable
              accessibilityLabel={t("common.back")}
              hitSlop={8}
              onPress={() => (parent ? goUp(parent) : router.back())}
              className="-ml-1 h-10 flex-row items-center gap-2 self-start rounded-full pr-3 web:hover:bg-white dark:web:hover:bg-ink-800"
            >
              <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
              {headline ? <Text className="text-base font-semibold text-ink-900 dark:text-ink-50">{title}</Text> : null}
            </Pressable>
            <Text
              accessibilityRole="header"
              className={`mt-2 font-display text-ink-900 dark:text-ink-50 ${wide ? "text-4xl" : "text-[34px] leading-[38px]"}`}
            >
              {headline ?? title}
            </Text>
            {subtitle ? <Text className="text-base text-ink-400 dark:text-ink-300">{subtitle}</Text> : null}
          </View>
          {loading ? (
            (skeleton ?? <SubPageSkeleton />)
          ) : loading === false ? (
            <FadeIn style={{ gap: wide ? 20 : 16 }}>{children}</FadeIn>
          ) : (
            children
          )}
        </View>
      </Scroll>
    </SafeAreaView>
  );
}

// A white card for a form or a block of text.
export function Card({ children }: { children: ReactNode }) {
  return (
    <View className="gap-4 rounded-[22px] bg-white p-5 dark:bg-ink-800" style={CARD_SHADOW}>
      {children}
    </View>
  );
}

// A tinted note -- `tone` "info" (teal) or "warning" (coral).
export function Note({ icon, tone = "info", children }: { icon: IconName; tone?: "info" | "warning"; children: ReactNode }) {
  return (
    <View className={`flex-row gap-2.5 rounded-[20px] p-4 ${tone === "warning" ? "bg-accent-50" : "bg-primary-100"}`}>
      <Ionicons name={icon} size={18} color={tone === "warning" ? "#C23A20" : "#0D7A52"} />
      <Text className={`flex-1 text-sm ${tone === "warning" ? "text-ink-700" : "text-primary-600"}`}>{children}</Text>
    </View>
  );
}

// The pale-coral tile a row leads with, as on the Settings screen; `solid` is the
// filled teal one (Log out, Meet members).
export function IconTile({ icon, solid = false }: { icon: IconName; solid?: boolean }) {
  return (
    // manrope-blue: a bare Cobalt glyph (the Figma's safety toolkit); solid keeps a tile.
    <View className={`h-9 w-9 items-center justify-center rounded-xl ${solid ? "bg-primary-500" : ""}`}>
      <Ionicons name={icon} size={22} color={solid ? "#FFFFFF" : "#0D7A52"} />
    </View>
  );
}

// One white card of rows with hairlines between them, with an optional small title
// just above it, as on the Settings screen.
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  // The shadow on an outer layer: the card clips its rows to the corners.
  const card = (
    <View className="rounded-[22px]" style={CARD_SHADOW}>
      <View className="overflow-hidden rounded-[22px] bg-white dark:bg-ink-800">
        {Children.toArray(children).map((child, index) => (
          <View key={index}>
            {index > 0 ? <View className="ml-16 mr-4 h-px bg-[#ECEBE6] dark:bg-ink-700" /> : null}
            {child}
          </View>
        ))}
      </View>
    </View>
  );
  if (!title) return card;
  return (
    <View className="gap-1.5">
      <Text className="ml-1 mt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-300">{title}</Text>
      {card}
    </View>
  );
}

// A row in a Group: icon tile, title and an optional line under it, then `right`
// (a value, a button) or, for a row that opens something, a ›.
// `leading` replaces the icon tile (an avatar, a circle's topic tile); `solid` gives
// the icon the filled teal tile; `bold` sets the title in semibold (a chosen option).
export function Item({
  icon,
  leading,
  solid = false,
  bold = false,
  title,
  subtitle,
  right,
  onPress,
}: {
  icon?: IconName;
  leading?: ReactNode;
  solid?: boolean;
  bold?: boolean;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
}) {
  const content = (
    <>
      {leading ?? (icon ? <IconTile icon={icon} solid={solid} /> : null)}
      <View className="flex-1">
        <Text className={`text-base text-ink-900 dark:text-ink-50 ${bold || subtitle ? "font-bold" : "font-medium"}`}>{title}</Text>
        {subtitle ? <Text className="text-[13px] text-ink-400 dark:text-ink-300">{subtitle}</Text> : null}
      </View>
      {right}
      {onPress && !right ? <Ionicons name="chevron-forward" size={18} color="#A0A1AA" /> : null}
    </>
  );
  const className = "flex-row items-center gap-3 px-4 py-3";
  return onPress ? (
    <Pressable onPress={onPress} className={`${className} web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700`}>
      {content}
    </Pressable>
  ) : (
    <View className={className}>{content}</View>
  );
}
