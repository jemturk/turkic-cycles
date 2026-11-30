import { Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import { useUpcomingEventsInCircles } from "@/hooks/useCircles";
import { CIRCLE_TOPIC_COLORS, type CircleTopic } from "@/constants/circles";
import { CARD_SHADOW } from "@/theme/surfaces";

// Desktop web's Circles screen (CirclesDesktop): the next few events across the
// circles you've joined, down the right. circleInfo maps circle id -> its name and topic (from
// the circles list already loaded there) for the line under each title.
export function UpcomingEventsRail({
  joinedCircleIds,
  circleInfo,
}: {
  joinedCircleIds: string[] | undefined;
  circleInfo: Map<string, { name: string; topic: string }>;
}) {
  const { t } = useTranslation();
  const { data: events } = useUpcomingEventsInCircles(joinedCircleIds);

  return (
    // pt-11: the heading lines up with the Circles title beside it.
    <View className="w-[340px] gap-3.5 pr-7 pt-11">
      <Text className="px-3 font-display text-[22px] text-ink-900 dark:text-ink-50">{t("circles.upcomingEvents")}</Text>
      {/* px/pt leave room for the cards' hover shadow, which the ScrollView would clip. */}
      <ScrollView contentContainerClassName="gap-3.5 px-3 pb-10 pt-1" showsVerticalScrollIndicator={false}>
        {events && events.length === 0 ? (
          // Nothing coming up: a card saying where events will come from.
          <View className="items-center gap-2 rounded-[22px] bg-white px-6 py-8 dark:bg-ink-800" style={CARD_SHADOW}>
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-100 dark:bg-ink-700">
              <Ionicons name="calendar-outline" size={22} color="#463BEF" />
            </View>
            <Text className="mt-1 font-semibold text-ink-900 dark:text-ink-50">{t("circles.noUpcomingEvents")}</Text>
            <Text className="text-center text-[13px] text-ink-400 dark:text-ink-300">{t("circles.upcomingRailHint")}</Text>
          </View>
        ) : null}
        {(events ?? []).map((event) => {
          const startsAt = new Date(event.starts_at);
          const circle = circleInfo.get(event.circle_id);
          // The date tile wears its circle's topic colors, like that circle's icon.
          const colors = CIRCLE_TOPIC_COLORS[circle?.topic as CircleTopic] ?? { bg: "bg-primary-100", fg: "#3A2FD6" };
          return (
            <Pressable
              key={event.id}
              onPress={() => router.push(`/(app)/circles/${event.circle_id}/events/${event.id}`, { withAnchor: true })}
              className="flex-row items-center gap-3.5 rounded-[22px] bg-white p-[18px] dark:bg-ink-800"
              style={CARD_SHADOW}
            >
              <View className={`h-14 w-[52px] items-center justify-center rounded-xl ${colors.bg}`}>
                <Text className="text-[11px] font-bold uppercase tracking-wider" style={{ color: colors.fg }}>
                  {format(startsAt, "MMM")}
                </Text>
                <Text className="text-xl font-bold" style={{ color: colors.fg }}>
                  {format(startsAt, "d")}
                </Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="font-semibold text-ink-900 dark:text-ink-50" numberOfLines={2}>
                  {event.title}
                </Text>
                <Text className="text-[13px] text-ink-700 dark:text-ink-200" numberOfLines={1}>
                  {circle?.name}
                </Text>
                <Text className="text-xs text-ink-400 dark:text-ink-300">{format(startsAt, "EEE h:mm a")}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
