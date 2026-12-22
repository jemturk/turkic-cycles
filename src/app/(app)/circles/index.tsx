import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";

import { useSession } from "@/hooks/useSession";
import { useMyProfile } from "@/hooks/useProfile";
import {
  useCircleMembers,
  useCircles,
  useJoinCircle,
  useMyCircleMemberships,
  useUpcomingEventCounts,
  useUpcomingEventsInCircles,
} from "@/hooks/useCircles";
import { useCanHost } from "@/hooks/useCanHost";
import { useIsNearby, useLocalFilter } from "@/stores/localFilter";
import { type CircleTopic } from "@/constants/circles";
import { RefreshableScrollView } from "@/components/RefreshableScrollView";
import { useWideLayout } from "@/hooks/useWideLayout";
import { CirclesDesktop } from "@/components/CirclesDesktop";
import { RowsSkeleton } from "@/components/Skeleton";
import { FadeIn } from "@/components/FadeIn";
import { CARD_SHADOW } from "@/theme/surfaces";
import { AppHeader } from "@/components/AppHeader";
import { AppMark } from "@/components/AppMark";
import { PRIMARY, DateTile, Headline, Hero, SectionHeading } from "@/components/design";
import type { Tables } from "@/types/database";

// Desktop web gets its own layout (CirclesDesktop): a two-column grid with filter
// chips and an upcoming-events column. This is the phone screen.
export default function Circles() {
  const wide = useWideLayout();
  return wide ? <CirclesDesktop /> : <CirclesPhone />;
}

// manrope-blue: where you are, a big headline, topic chips, then the circles as
// cards with their people's faces -- after the first, "Make a little time." (the next
// events) and a nudge towards the Newcomers circle.
function CirclesPhone() {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: profile } = useMyProfile(userId);
  const { data: circles, refetch, isRefetching, isLoading } = useCircles();
  const { data: memberships } = useMyCircleMemberships(userId);
  const { data: eventCounts, refetch: refetchEventCounts } = useUpcomingEventCounts();
  const joinCircle = useJoinCircle(userId);
  const { canHost } = useCanHost(userId);
  const localEnabled = useLocalFilter((s) => s.enabled);
  const localStatus = useLocalFilter((s) => s.status);
  const setLocalEnabled = useLocalFilter((s) => s.setEnabled);
  const isNearby = useIsNearby();
  const nearMeOn = localEnabled || localStatus === "locating";
  const [topic, setTopic] = useState<CircleTopic | "all">("all");

  const joinedIds = new Set(memberships ?? []);
  const nearby = (circles ?? []).filter(isNearby);
  const topics = [...new Set(nearby.map((c) => c.topic as CircleTopic))];
  const shownCircles = nearby.filter((c) => topic === "all" || c.topic === topic);
  // The next events in the circles you're in, or in the ones shown if you're in none.
  const eventCircleIds = joinedIds.size > 0 ? [...joinedIds] : shownCircles.map((c) => c.id);
  const { data: events } = useUpcomingEventsInCircles(circles ? eventCircleIds : undefined, 3);
  const circleById = new Map((circles ?? []).map((c) => [c.id, c]));
  const newcomers = nearby.find((c) => c.topic === "newcomers" && !joinedIds.has(c.id));
  const place = [profile?.city, profile?.state].filter(Boolean).join(", ");

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <Stack.Screen
        options={{
          header: () => (
            <AppHeader
              left={
                <View className="flex-1 flex-row items-center gap-2">
                  <AppMark size={30} />
                  <Text className="font-display text-[24px] text-primary-500 dark:text-primary-400">Halka</Text>
                </View>
              }
              action={
                canHost ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("circles.newCircle")}
                    hitSlop={8}
                    onPress={() => router.push("/(app)/circles/new", { withAnchor: true })}
                  >
                    <Ionicons name="add" size={28} color={PRIMARY} />
                  </Pressable>
                ) : null
              }
            />
          ),
        }}
      />
      <RefreshableScrollView
        refreshing={isRefetching}
        onRefresh={() => {
          refetch();
          refetchEventCounts();
        }}
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-10 pt-3"
      >
        <View className="gap-2">
          {/* Where you are; tap for Near me (circles within 50 miles). */}
          <Pressable
            accessibilityRole="switch"
            aria-checked={nearMeOn}
            accessibilityHint={t("circles.localHint")}
            onPress={() => setLocalEnabled(!nearMeOn)}
            className="flex-row items-center gap-1.5 self-start"
          >
            <Ionicons name={nearMeOn ? "location" : "location-outline"} size={14} color={PRIMARY} />
            <Text className="text-xs font-bold uppercase tracking-wider text-primary-500 dark:text-primary-400">
              {nearMeOn ? t("circles.nearMe") : place || t("design.circlesHere")}
            </Text>
            <Ionicons name={nearMeOn ? "checkmark" : "chevron-down"} size={14} color={PRIMARY} />
          </Pressable>
          <Headline>{t("design.homeHeadline")}</Headline>
        </View>

        {localStatus === "denied" || localStatus === "unavailable" ? (
          <Text className="-mt-2 text-xs text-accent-600">
            {localStatus === "denied" ? t("circles.locationDenied") : t("circles.locationUnavailable")}
          </Text>
        ) : null}

        {topics.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerClassName="gap-2 px-5">
            {(["all", ...topics] as const).map((value) => {
              const on = topic === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => setTopic(value)}
                  aria-selected={on}
                  className={`h-10 justify-center rounded-full px-5 ${on ? "bg-primary-500" : "bg-white dark:bg-ink-800"}`}
                >
                  <Text className={`text-sm font-semibold ${on ? "text-white" : "text-ink-900 dark:text-ink-50"}`}>
                    {value === "all" ? t("circles.filterAll") : t(`constants.circleTopics.${value}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {isLoading ? <RowsSkeleton rows={3} avatar={48} /> : null}

        {circles && shownCircles.length === 0 ? (
          <Text className="text-base text-ink-700 dark:text-ink-200">
            {localEnabled ? t("circles.noLocalCircles") : t("circles.noCircles")}
          </Text>
        ) : null}

        {shownCircles.length > 0 ? (
          <FadeIn style={{ gap: 20 }}>
            {shownCircles.map((circle, index) => (
              <View key={circle.id} style={{ gap: 20 }}>
                <CircleCard
                  circle={circle}
                  upcoming={eventCounts?.[circle.id] ?? 0}
                  joined={joinedIds.has(circle.id)}
                  joining={joinCircle.isPending}
                  onJoin={() => joinCircle.mutate(circle.id)}
                />
                {index === 0 && events && events.length > 0 ? (
                  <View className="gap-3">
                    <SectionHeading title={t("design.makeTime")} />
                    {events.map((event) => {
                      const startsAt = new Date(event.starts_at);
                      return (
                        <Pressable
                          key={event.id}
                          onPress={() =>
                            router.push(`/(app)/circles/${event.circle_id}/events/${event.id}`, { withAnchor: true })
                          }
                          className="flex-row items-center gap-4 rounded-[20px] bg-white p-3 dark:bg-ink-800"
                          style={CARD_SHADOW}
                        >
                          <DateTile month={format(startsAt, "MMM")} day={format(startsAt, "d")} />
                          <View className="flex-1 gap-0.5">
                            <Text className="text-[11px] font-bold uppercase tracking-wider text-primary-500 dark:text-primary-400">
                              {format(startsAt, "EEE, MMM d · h:mm a")}
                            </Text>
                            <Text className="text-base font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
                              {event.title}
                            </Text>
                            <Text className="text-[13px] text-ink-400 dark:text-ink-300" numberOfLines={1}>
                              {[
                                event.location ?? circleById.get(event.circle_id)?.name,
                                t("circles.goingCount", { count: event.going_count }),
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
                {index === 0 && newcomers && newcomers.id !== circle.id ? (
                  <Pressable
                    onPress={() => router.push(`/(app)/circles/${newcomers.id}`, { withAnchor: true })}
                    className="flex-row items-center gap-3 rounded-[20px] bg-ink-900 px-5 py-4 dark:bg-ink-800"
                  >
                    <View className="flex-1 gap-0.5">
                      <Text className="text-base font-bold text-white">{t("design.newcomersBanner")}</Text>
                      <Text className="text-[13px] font-semibold text-citron-300">{t("design.newcomersBannerCta")}</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={22} color="#DCFA76" />
                  </Pressable>
                ) : null}
              </View>
            ))}
          </FadeIn>
        ) : null}
      </RefreshableScrollView>
    </SafeAreaView>
  );
}

// A circle as a card: its hero (members' faces on its colour), name, members and
// upcoming events, and Join for circles you're not in.
function CircleCard({
  circle,
  upcoming,
  joined,
  joining,
  onJoin,
}: {
  circle: Tables<"circles">;
  upcoming: number;
  joined: boolean;
  joining: boolean;
  onJoin: () => void;
}) {
  const { t } = useTranslation();
  const { data: members } = useCircleMembers(circle.id, 5);
  return (
    <Pressable
      onPress={() => router.push(`/(app)/circles/${circle.id}`, { withAnchor: true })}
      className="overflow-hidden rounded-[24px] bg-white dark:bg-ink-800"
      style={CARD_SHADOW}
    >
      <View className="p-2 pb-0">
        <Hero topic={circle.topic} faces={members} chip={t(`constants.circleTopics.${circle.topic}`)} height={150} />
      </View>
      <View className="flex-row items-center gap-3 px-5 pb-5 pt-4">
        <View className="flex-1 gap-1">
          <Text className="font-display text-[20px] leading-[26px] text-ink-900 dark:text-ink-50" numberOfLines={1}>
            {circle.name}
          </Text>
          <Text className="text-[13px] text-ink-400 dark:text-ink-300" numberOfLines={1}>
            {[
              t("circles.membersCount", { count: circle.member_count }),
              t("circles.upcomingEventsCount", { count: upcoming }),
            ].join(" · ")}
          </Text>
        </View>
        {joined ? (
          <Ionicons name="arrow-forward" size={22} color={PRIMARY} />
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={joining}
            onPress={(e) => {
              // Don't also open the circle underneath.
              e.stopPropagation();
              onJoin();
            }}
            className="h-10 justify-center rounded-xl bg-primary-500 px-4"
          >
            <Text className="text-sm font-bold text-white">{t("circles.join")}</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}
