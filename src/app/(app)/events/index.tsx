import { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";

import { useSession } from "@/hooks/useSession";
import { useCircles, useMyCircleMemberships, useMyUpcomingEvents, useUpcomingEventsInCircles } from "@/hooks/useCircles";
import { RefreshableScrollView } from "@/components/RefreshableScrollView";
import { RowsSkeleton } from "@/components/Skeleton";
import { EmptyState } from "@/components/EmptyState";
import { FadeIn } from "@/components/FadeIn";
import { Chip } from "@/components/Chip";
import { DateTile, Headline } from "@/components/design";
import { CARD_SHADOW } from "@/theme/surfaces";

type EventRow = {
  id: string;
  circle_id: string;
  title: string;
  starts_at: string;
  location: string | null;
  going_count: number;
};

// The Events tab: upcoming events across the circles you're in, or just the ones
// you've RSVP'd to ("My RSVPs"). Events have no photos, so they're date-tile rows
// like the "Make a little time" strip on Circles -- tapping opens the event.
export default function Events() {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: memberships } = useMyCircleMemberships(userId);
  const { data: circles } = useCircles();
  const circleById = new Map((circles ?? []).map((c) => [c.id, c.name] as [string, string]));
  const [tab, setTab] = useState<"upcoming" | "mine">("upcoming");

  const upcoming = useUpcomingEventsInCircles(memberships, 50);
  const mine = useMyUpcomingEvents(userId);
  const active = tab === "upcoming" ? upcoming : mine;
  const events = (active.data ?? []) as EventRow[];

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <RefreshableScrollView
        refreshing={active.isRefetching}
        onRefresh={() => {
          upcoming.refetch();
          mine.refetch();
        }}
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-10 pt-3"
      >
        <View className="gap-1">
          <Headline>{t("design.eventsHeadline")}</Headline>
          <Text className="text-base text-ink-400 dark:text-ink-300">{t("design.eventsSub")}</Text>
        </View>

        <View className="flex-row gap-2">
          <Chip label={t("design.upcoming")} selected={tab === "upcoming"} onPress={() => setTab("upcoming")} />
          <Chip label={t("design.myRsvps")} selected={tab === "mine"} onPress={() => setTab("mine")} />
        </View>

        {active.isLoading ? (
          <RowsSkeleton />
        ) : events.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            label={tab === "upcoming" ? t("design.noUpcoming") : t("design.noRsvps")}
            className="py-20"
          />
        ) : (
          <FadeIn style={{ gap: 12 }}>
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
                      {[event.location ?? circleById.get(event.circle_id), t("circles.goingCount", { count: event.going_count })]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </FadeIn>
        )}
      </RefreshableScrollView>
    </SafeAreaView>
  );
}
