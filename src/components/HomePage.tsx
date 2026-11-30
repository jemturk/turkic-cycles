import { useEffect, useRef, type ReactNode } from "react";
import { Image, Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { Link, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { AppMark } from "@/components/AppMark";
import { SiteFooter } from "@/components/SiteFooter";
import { StoreBadges } from "@/components/StoreBadges";
import { Text } from "@/components/Text";
import { CARD_SHADOW } from "@/theme/surfaces";
import { useWideLayout } from "@/hooks/useWideLayout";

// The website's homepage (joinhalka.com/, signed out, on the web only -- app/index.tsx):
// what Halka is, how it works, the kinds of circles, safety, and ways in (the store
// badges, Join, Log in). The app itself starts at Log in / Sign up. The example people
// are the mock faces of people who don't exist (public/mock-faces); the circles are
// kinds of circles, not real ones with dates that would go stale.
const SECTION_IDS = ["how", "circles", "safety"] as const;
type SectionId = (typeof SECTION_IDS)[number];

const FACES = ["/mock-faces/g-019.jpg", "/mock-faces/g-002.jpg", "/mock-faces/g-006.jpg", "/mock-faces/g-013.jpg"];

function Section({ children, onY, className = "" }: { children: ReactNode; onY?: (y: number) => void; className?: string }) {
  return (
    <View onLayout={onY ? (e) => onY(e.nativeEvent.layout.y) : undefined} className={`w-full px-6 ${className}`}>
      <View className="mx-auto w-full max-w-[1200px]">{children}</View>
    </View>
  );
}

function Heading({ title, subtitle, center = false }: { title: string; subtitle?: string; center?: boolean }) {
  return (
    <View className={`gap-3 ${center ? "items-center" : "max-w-[680px]"}`}>
      <Text role="heading" aria-level={2} className={`font-display text-4xl text-ink-900 dark:text-ink-50 ${center ? "text-center" : ""}`}>
        {title}
      </Text>
      {subtitle ? (
        <Text className={`text-lg leading-7 text-ink-700 dark:text-ink-200 ${center ? "text-center" : ""}`}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

// A link drawn as a pill button. The Pressable (asChild) lays it out, so the label
// sits centred in the pill; a plain styled <Link> is inline text on the web and
// pinned its label to the top.
function ButtonLink({
  href,
  label,
  variant = "outline",
  size = "lg",
}: {
  href: Href;
  label: string;
  variant?: "solid" | "outline" | "plain";
  size?: "sm" | "md" | "lg";
}) {
  const box = size === "lg" ? "h-12 px-6" : size === "md" ? "h-10 px-5" : "h-9 px-4";
  const look =
    variant === "solid"
      ? "bg-primary-500 web:hover:bg-primary-600"
      : variant === "outline"
        ? "border border-teal-100 bg-white web:hover:bg-primary-100/40 dark:border-ink-700 dark:bg-ink-800"
        : "web:hover:bg-primary-100/40 dark:web:hover:bg-ink-800";
  const text = variant === "solid" ? "text-white" : variant === "outline" ? "text-primary-500" : "text-ink-900 dark:text-ink-50";
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" className={`items-center justify-center rounded-full ${box} ${look}`}>
        <Text className={`font-semibold ${size === "lg" ? "text-base" : size === "md" ? "text-[15px]" : "text-sm"} ${text}`}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const STEPS = [
  { key: "s1", icon: "people-circle-outline", bg: "bg-primary-100", color: "#0D7A52" },
  { key: "s2", icon: "calendar-outline", bg: "bg-accent-50", color: "#C1440E" },
  { key: "s3", icon: "people-outline", bg: "bg-gold-100", color: "#9C7A28" },
] as const;

const CIRCLES = [
  { key: "c1", icon: "people-outline", bg: "bg-teal-50", color: "#2C8B80", faces: [0, 1, 2] },
  { key: "c2", icon: "musical-notes-outline", bg: "bg-teal-100", color: "#206E65", faces: [3, 0] },
  { key: "c3", icon: "compass-outline", bg: "bg-gold-100", color: "#9C7A28", faces: [2, 1, 3] },
] as const;

const SAFETY_POINTS = ["verified", "adults", "plans", "report"] as const;

export function HomePage() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const roomy = width >= 900;
  const pinFooter = useWideLayout();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef<Partial<Record<SectionId, number>>>({});

  // The browser tab's title and the description search engines show.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = t("home.metaTitle");
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", t("home.metaDescription"));
  }, [t]);

  function scrollTo(id: SectionId) {
    const y = sectionY.current[id];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
  }

  const chips = t("home.roots.chips", { returnObjects: true }) as unknown as string[];

  return (
    <View className="flex-1 bg-primary-50 dark:bg-ink-950">
      {/* The header stays put at every size, with a hairline under it; the page scrolls
          between it and the footer, which stays put too on a desktop-width window. */}
      <View className="border-b border-ink-100 bg-primary-50 dark:border-ink-800 dark:bg-ink-950">
        {/* Header */}
        {/* Kept slim, since it stays on screen: smaller still on a phone. */}
        <Section className={roomy ? "py-3" : "py-2"}>
          <View className={`flex-row flex-wrap items-center gap-y-3 ${roomy ? "gap-x-8" : "gap-x-2"}`}>
            <Pressable accessibilityRole="link" accessibilityLabel="Halka" onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} className="flex-row items-center gap-2.5">
              <AppMark size={roomy ? 32 : 28} />
              <Text className={`font-display text-ink-900 dark:text-ink-50 ${roomy ? "text-2xl" : "text-xl"}`}>Halka</Text>
            </Pressable>
            {roomy ? (
              <View role="navigation" className="flex-1 flex-row gap-7">
                {SECTION_IDS.map((id) => (
                  <Pressable key={id} onPress={() => scrollTo(id)}>
                    <Text className="text-[15px] text-ink-700 web:hover:text-primary-600 dark:text-ink-200">{t(`home.nav.${id}`)}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <View className="flex-1" />
            )}
            <View className="flex-row items-center gap-1">
              <ButtonLink href="/(auth)/login" label={t("home.nav.login")} variant="plain" size={roomy ? "md" : "sm"} />
              <ButtonLink href="/(auth)/sign-up" label={t("home.nav.join")} variant="solid" size={roomy ? "md" : "sm"} />
            </View>
          </View>
        </Section>
      </View>
      <ScrollView ref={scrollRef} className="flex-1" contentContainerClassName="grow">
        {/* Hero */}
        <Section className="pt-12">
          <View className="mx-auto w-full max-w-[860px] items-center gap-5">
            <View className="rounded-full bg-primary-100 px-3.5 py-1.5 dark:bg-ink-800">
              <Text className="text-sm font-semibold text-primary-600 dark:text-primary-400">{t("home.hero.eyebrow")}</Text>
            </View>
            <Text role="heading" aria-level={1} className={`text-center font-display text-ink-900 dark:text-ink-50 ${roomy ? "text-6xl" : "text-5xl"}`}>
              {t("home.hero.title")}
            </Text>
            <Text className="max-w-[680px] text-center text-xl leading-8 text-ink-700 dark:text-ink-200">{t("home.hero.body")}</Text>
            <View className="mt-1 flex-row flex-wrap items-center justify-center gap-3.5">
              <StoreBadges />
              <ButtonLink href="/(auth)/sign-up" label={t("home.hero.web")} />
            </View>
            <Text className="text-center text-sm text-ink-400 dark:text-ink-300">{t("home.hero.note")}</Text>
          </View>
          <Image
            source={{ uri: "/home/hero.jpg" }}
            accessibilityLabel={t("home.hero.imageAlt")}
            resizeMode="cover"
            className="mt-12 w-full rounded-[28px]"
            style={{ aspectRatio: 2400 / 1029 }}
          />
        </Section>

        {/* How it works */}
        <Section className="pt-24" onY={(y) => (sectionY.current.how = y)}>
          <View className="gap-10">
            <Heading title={t("home.how.title")} subtitle={t("home.how.subtitle")} />
            <View className="flex-row flex-wrap gap-6">
              {STEPS.map(({ key, icon, bg, color }) => (
                <View key={key} className="min-w-[280px] flex-1 gap-3.5 rounded-3xl bg-white p-8 dark:bg-ink-800" style={CARD_SHADOW}>
                  <View className={`h-[52px] w-[52px] items-center justify-center rounded-2xl ${bg}`}>
                    <Ionicons name={icon} size={26} color={color} />
                  </View>
                  <Text role="heading" aria-level={3} className="font-display text-2xl text-ink-900 dark:text-ink-50">
                    {t(`home.how.${key}Title`)}
                  </Text>
                  <Text className="text-base leading-6 text-ink-700 dark:text-ink-200">{t(`home.how.${key}Body`)}</Text>
                </View>
              ))}
            </View>
          </View>
        </Section>

        {/* Circles */}
        <Section className="pt-24" onY={(y) => (sectionY.current.circles = y)}>
          <View className="gap-10">
            <View className="flex-row flex-wrap items-end justify-between gap-4">
              <Heading title={t("home.circles.title")} subtitle={t("home.circles.subtitle")} />
              <Link href="/(auth)/sign-up" className="text-base font-semibold text-primary-500 web:hover:underline">
                {t("home.nav.join")} →
              </Link>
            </View>
            <View className="flex-row flex-wrap gap-6">
              {CIRCLES.map(({ key, icon, bg, color, faces }) => (
                <View key={key} className="min-w-[300px] flex-1 gap-3.5 rounded-3xl bg-white p-7 dark:bg-ink-800" style={CARD_SHADOW}>
                  <View className={`h-12 w-12 items-center justify-center rounded-[15px] ${bg}`}>
                    <Ionicons name={icon} size={22} color={color} />
                  </View>
                  <Text role="heading" aria-level={3} className="font-display text-xl text-ink-900 dark:text-ink-50">
                    {t(`home.circles.${key}Name`)}
                  </Text>
                  <Text className="text-[15px] leading-6 text-ink-700 dark:text-ink-200">{t(`home.circles.${key}Body`)}</Text>
                  <View className="mt-auto flex-row pt-1">
                    {faces.map((f, i) => (
                      <Image
                        key={f}
                        source={{ uri: FACES[f] }}
                        className="h-8 w-8 rounded-full border-2 border-white dark:border-ink-800"
                        style={{ marginLeft: i === 0 ? 0 : -8 }}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Section>

        {/* Safety */}
        <Section className="pt-24" onY={(y) => (sectionY.current.safety = y)}>
          <View className={`flex-row flex-wrap items-center gap-12 rounded-[32px] bg-white dark:bg-ink-800 ${roomy ? "p-16" : "p-7"}`} style={CARD_SHADOW}>
            <View className="min-w-[280px] flex-1 gap-4">
              <Heading title={t("home.safety.title")} subtitle={t("home.safety.subtitle")} />
              <View className="mt-2 gap-4">
                {SAFETY_POINTS.map((p) => (
                  <View key={p} className="flex-row gap-3">
                    <Ionicons name="checkmark" size={22} color="#0D7A52" style={{ marginTop: 1 }} />
                    <Text className="flex-1 text-base leading-6 text-ink-900 dark:text-ink-50">
                      <Text className="font-semibold">{t(`home.safety.${p}Title`)}</Text> {t(`home.safety.${p}Body`)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
            {/* A small picture of the Safety Center: a shared plan and the tools. */}
            <View aria-hidden className="min-w-[280px] flex-1 gap-3 rounded-3xl bg-primary-50 p-6 dark:bg-ink-900">
              <Text className="text-xs font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-300">{t("home.safety.panelPlans")}</Text>
              <View className="gap-3 rounded-[18px] bg-white p-4 dark:bg-ink-800">
                <View className="flex-row items-start gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent-50">
                    <Ionicons name="time-outline" size={20} color="#C1440E" />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="font-semibold text-ink-900 dark:text-ink-50">{t("home.safety.planTitle")}</Text>
                    <Text className="text-sm text-ink-700 dark:text-ink-200">{t("home.safety.planWhen")}</Text>
                    <Text className="text-[13px] text-ink-400 dark:text-ink-300">{t("home.safety.planCheck")}</Text>
                  </View>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  <View className="h-[38px] justify-center rounded-full bg-primary-500 px-4">
                    <Text className="text-sm font-semibold text-white">{t("home.safety.checkIn")}</Text>
                  </View>
                  <View className="h-[38px] justify-center rounded-full border border-primary-100 px-4 dark:border-ink-700">
                    <Text className="text-sm font-semibold text-primary-500">{t("home.safety.alert")}</Text>
                  </View>
                </View>
              </View>
              <View className="rounded-[18px] bg-white dark:bg-ink-800">
                {(
                  [
                    ["shield-checkmark-outline", "rowVerify"],
                    ["location-outline", "rowShare"],
                    ["flag-outline", "rowReport"],
                  ] as const
                ).map(([icon, key], i) => (
                  <View key={key} className={`flex-row items-center gap-3 px-4 py-3.5 ${i < 2 ? "border-b border-ink-50 dark:border-ink-700" : ""}`}>
                    <View className="h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-accent-50">
                      <Ionicons name={icon} size={18} color="#C1440E" />
                    </View>
                    <Text className="text-[15px] text-ink-900 dark:text-ink-50">{t(`home.safety.${key}`)}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </Section>

        {/* Roots and languages */}
        <Section className="pt-24">
          <View className="mx-auto w-full max-w-[900px] items-center gap-5">
            <Heading title={t("home.roots.title")} subtitle={t("home.roots.body")} center />
            <View className="mt-2 flex-row flex-wrap justify-center gap-2.5">
              {chips.map((chip) => (
                <View key={chip} className="rounded-full border border-ink-100 bg-white px-4 py-2 dark:border-ink-700 dark:bg-ink-800">
                  <Text className="text-[15px] text-ink-900 dark:text-ink-50">{chip}</Text>
                </View>
              ))}
            </View>
          </View>
        </Section>

        {/* Closing call to action */}
        <Section className="py-24">
          <View className={`items-center gap-5 rounded-[32px] bg-primary-100 px-6 dark:bg-ink-800 ${roomy ? "py-[72px]" : "py-10"}`}>
            <AppMark size={72} />
            <Text role="heading" aria-level={2} className="text-center font-display text-4xl text-ink-900 dark:text-ink-50">
              {t("home.cta.title")}
            </Text>
            <Text className="max-w-[560px] text-center text-lg leading-7 text-ink-900 dark:text-ink-200">{t("home.cta.body")}</Text>
            <View className="flex-row flex-wrap items-center justify-center gap-3.5">
              <StoreBadges />
              <ButtonLink href="/(auth)/sign-up" label={t("home.cta.button")} variant="solid" />
            </View>
          </View>
        </Section>

        {pinFooter ? null : <SiteFooter />}
      </ScrollView>
      {pinFooter ? <SiteFooter /> : null}
    </View>
  );
}
