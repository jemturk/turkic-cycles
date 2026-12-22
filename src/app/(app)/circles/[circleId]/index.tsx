import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";

import {
  useCircle,
  useCircleEvents,
  useCircleMembers,
  useJoinCircle,
  useLeaveCircle,
  useMyCircleMemberships,
  useDeleteCircle,
  useMyCircleRole,
} from "@/hooks/useCircles";
import { CircleMenu } from "@/components/CircleMenu";
import { useCanHost } from "@/hooks/useCanHost";
import { useSession } from "@/hooks/useSession";
import { CIRCLE_TOPIC_COLORS, CIRCLE_TOPIC_ICONS, type CircleTopic } from "@/constants/circles";
import { CirclePageSkeleton } from "@/components/CircleHeader";
import { RefreshableScrollView } from "@/components/RefreshableScrollView";
import { useWideLayout } from "@/hooks/useWideLayout";
import { goUp } from "@/lib/goUp";
import { CARD_SHADOW } from "@/theme/surfaces";
import { confirmAlert, showAlert } from "@/lib/alert";
import { Bone, EventCardsSkeleton, RowsSkeleton, SkeletonPulse } from "@/components/Skeleton";
import { Avatar } from "@/components/Avatar";
import { BackHeader, PRIMARY, DateTile, Headline, Hero, PrimaryButton } from "@/components/design";

type Tab = "upcoming" | "past";

// Desktop web: event cards at least this wide, at most three to a row.
const WIDE_GAP = 16;
const WIDE_MIN_CARD_WIDTH = 300;
const WIDE_MAX_COLUMNS = 3;
// Desktop web: the Members panel beside the events, and how many faces it shows.
const MEMBERS_PANEL_WIDTH = 300;
const MEMBERS_SHOWN = 9;
// The whole page's width cap (padding included): two event cards and the panel.
const WIDE_MAX_PAGE_WIDTH = 1280;

// Desktop web: the circle's people beside its events -- a few faces, See all (the
// members page) and Meet members, so the page isn't only an events list.
function MembersPanel({ circleId, count }: { circleId: string; count: number }) {
  const { t } = useTranslation();
  const { data: members } = useCircleMembers(circleId);
  const openMembers = () => router.push(`/(app)/circles/${circleId}/members`, { withAnchor: true });
  return (
    <View
      className="gap-4 rounded-[22px] bg-white p-5 dark:bg-ink-800"
      style={[{ width: MEMBERS_PANEL_WIDTH }, CARD_SHADOW]}
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-lg text-ink-900 dark:text-ink-50">{t("circles.members")}</Text>
        <Pressable onPress={openMembers} hitSlop={8} accessibilityRole="link">
          <Text className="text-sm font-medium text-primary-600 web:hover:underline dark:text-primary-400">
            {t("circles.seeAll", { count })}
          </Text>
        </Pressable>
      </View>
      <View className="flex-row flex-wrap" style={{ rowGap: 12 }}>
        {members
          ? members.slice(0, MEMBERS_SHOWN).map((member) => (
              <Pressable
                key={member.userId}
                onPress={() => router.push(`/(app)/user/${member.userId}`, { withAnchor: true })}
                className="items-center gap-1 rounded-xl py-1 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
                style={{ width: "33.333%" }}
              >
                <Avatar uri={member.avatarUrl} name={member.displayName} size={56} />
                <Text className="text-xs text-ink-900 dark:text-ink-50" numberOfLines={1}>
                  {member.displayName || t("common.member")}
                </Text>
              </Pressable>
            ))
          : Array.from({ length: Math.min(count, MEMBERS_SHOWN) || 3 }, (_, index) => (
              <SkeletonPulse key={index} style={{ width: "33.333%", alignItems: "center", gap: 6 }}>
                <Bone className="h-14 w-14 rounded-full" />
                <Bone className="h-2.5 w-12 rounded-full" />
              </SkeletonPulse>
            ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/(app)/circles/${circleId}/discover`, { withAnchor: true })}
        className="h-11 flex-row items-center justify-center gap-2 rounded-full bg-primary-500 web:hover:bg-primary-600"
      >
        <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
        <Text className="text-[15px] font-semibold text-white">{t("circles.meetMembers")}</Text>
      </Pressable>
    </View>
  );
}

export default function CircleEvents() {
  const { t } = useTranslation();
  const { circleId } = useLocalSearchParams<{ circleId: string }>();
  const { data: circle, isLoading: circleLoading } = useCircle(circleId);
  const { data: events, refetch, isRefetching } = useCircleEvents(circleId);
  const [tab, setTab] = useState<Tab>("upcoming");
  const { session } = useSession();
  const { data: role } = useMyCircleRole(circleId, session?.user.id);
  const { canHost } = useCanHost(session?.user.id);
  const { data: memberships } = useMyCircleMemberships(session?.user.id);
  const joinCircle = useJoinCircle(session?.user.id);
  const leaveCircle = useLeaveCircle(session?.user.id);
  const deleteCircle = useDeleteCircle(session?.user.id);
  const isJoined = (memberships ?? []).includes(circleId);

  // The owner only (the database checks too, migration 0069). Asks first, then goes back
  // to the Circles list.
  async function confirmDelete() {
    if (!circle) return;
    const ok = await confirmAlert(t("circles.deleteCircleTitle", { name: circle.name }), t("circles.deleteCircleBody"), {
      confirmLabel: t("circles.deleteCircle"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    });
    if (!ok) return;
    deleteCircle.mutate(circleId, {
      onSuccess: () => router.replace("/(app)/circles"),
      onError: (error) => showAlert(t("circles.deleteFailed"), error.message),
    });
  }
  function openMembers() {
    router.push(`/(app)/circles/${circleId}/members`, { withAnchor: true });
  }
  // Join circle, or Leave circle behind a confirmation. In the header on a phone (in
  // place of search and your avatar), in the title row on desktop.
  const menu = circle ? (
    <CircleMenu
      circleName={circle.name}
      isJoined={isJoined}
      busy={joinCircle.isPending || leaveCircle.isPending || deleteCircle.isPending}
      onJoin={() => joinCircle.mutate(circleId)}
      onLeave={() => leaveCircle.mutate(circleId)}
      onDelete={role === "owner" ? confirmDelete : undefined}
      onMembers={openMembers}
    />
  ) : null;
  // Same rule the database enforces for creating events (migration 0074).
  const canAddEvent = canHost && (role === "owner" || role === "moderator");
  const wide = useWideLayout();
  const [gridWidth, setGridWidth] = useState(0);

  // Up to the Circles list (goUp), however the circle was opened.
  function goBack() {
    goUp("/(app)/circles");
  }

  if (!circle) return circleLoading ? <CirclePageSkeleton onBack={goBack} wide={wide} /> : null;

  const shown = events?.[tab] ?? [];
  const topic = circle.topic as CircleTopic;

  function goingLine(event: (typeof shown)[number]) {
    return [
      event.going_count > 0 ? t("circles.goingCount", { count: event.going_count }) : null,
      event.interested_count > 0 ? t("circles.interestedCount", { count: event.interested_count }) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  // Desktop web: a large title row (back, the topic icon, name, details, Add event),
  // then two columns: the description, Upcoming / Past as chips and the events as a
  // grid of cards whose date tiles wear the circle's topic colors (as in the Circles
  // screen's events column), and beside them the Members panel.
  if (wide) {
    const columns = Math.min(
      WIDE_MAX_COLUMNS,
      Math.max(1, Math.floor((gridWidth + WIDE_GAP) / (WIDE_MIN_CARD_WIDTH + WIDE_GAP))),
    );
    const cardWidth = gridWidth > 0 ? Math.floor((gridWidth - WIDE_GAP * (columns - 1)) / columns) : 0;
    const place = [circle.city, circle.state].filter(Boolean).join(", ");
    return (
      <ScrollView
        className="flex-1 bg-primary-50 dark:bg-ink-950"
        contentContainerClassName="gap-5 px-20 pb-10 pt-9"
        // At most this wide on a big screen, so the events and the Members panel stay
        // together instead of drifting to opposite edges.
        contentContainerStyle={{ maxWidth: WIDE_MAX_PAGE_WIDTH }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-4">
          <Pressable
            accessibilityLabel={t("common.back")}
            hitSlop={8}
            onPress={goBack}
            className="h-10 w-10 items-center justify-center rounded-full web:hover:bg-white dark:web:hover:bg-ink-800"
          >
            <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
          </Pressable>
          <View className={`h-14 w-14 items-center justify-center rounded-2xl ${CIRCLE_TOPIC_COLORS[topic].bg}`}>
            <Ionicons name={CIRCLE_TOPIC_ICONS[topic]} size={26} color={CIRCLE_TOPIC_COLORS[topic].fg} />
          </View>
          <View className="flex-1 gap-1">
            <Text className="font-display text-4xl text-ink-900 dark:text-ink-50" numberOfLines={1}>
              {circle.name}
            </Text>
            {/* The member count opens the members, as on a phone. */}
            <Pressable
              onPress={openMembers}
              accessibilityRole="button"
              className="flex-row items-center gap-1.5 self-start rounded-full bg-white py-1 pl-3 pr-2 web:hover:bg-primary-100 dark:bg-ink-800 dark:web:hover:bg-ink-700"
              style={CARD_SHADOW}
            >
              <Ionicons name="people" size={14} className="text-primary-500 dark:text-primary-400" />
              <Text className="text-sm font-medium text-ink-900 dark:text-ink-50">
                {[t("circles.membersCount", { count: circle.member_count }), place].filter(Boolean).join(" · ")}
              </Text>
              <Ionicons name="chevron-forward" size={16} className="text-ink-700 dark:text-ink-200" />
            </Pressable>
          </View>
          {isJoined ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/(app)/chat/circle/${circleId}`, { withAnchor: true })}
              className="h-11 flex-row items-center justify-center gap-1.5 rounded-full border border-primary-100 bg-white px-5 web:hover:bg-primary-100 dark:border-ink-700 dark:bg-ink-800"
            >
              <Ionicons name="megaphone-outline" size={18} color={PRIMARY} />
              <Text className="text-[15px] font-semibold text-primary-500 dark:text-primary-400">{t("circles.announcements")}</Text>
            </Pressable>
          ) : null}
          {canAddEvent ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/(app)/circles/${circleId}/events/new`, { withAnchor: true })}
              className="h-11 flex-row items-center justify-center gap-1.5 rounded-full bg-primary-500 px-5 web:hover:bg-primary-600"
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text className="text-[15px] font-semibold text-white">{t("circles.addEvent")}</Text>
            </Pressable>
          ) : null}
          {menu}
        </View>

        {circle.description ? (
          <Text className="max-w-[760px] text-lg leading-7 text-ink-700 dark:text-ink-200">{circle.description}</Text>
        ) : null}

        <View className="flex-row items-start gap-8">
          <View className="flex-1 gap-5">
            <View className="flex-row gap-2">
              {(["upcoming", "past"] as const).map((value) => {
                const selected = tab === value;
                const count = events?.[value].length ?? 0;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    aria-pressed={selected}
                    onPress={() => setTab(value)}
                    className={`h-9 flex-row items-center gap-2 rounded-full px-4 ${
                      selected ? "bg-primary-500" : "border border-primary-100 bg-white dark:border-ink-700 dark:bg-ink-800"
                    }`}
                  >
                    <Text className={`text-sm ${selected ? "font-semibold text-white" : "text-ink-900 dark:text-ink-50"}`}>
                      {t(`circles.${value}`)}
                    </Text>
                    {count > 0 ? (
                      <Text className={`text-xs ${selected ? "text-white/85" : "text-ink-400 dark:text-ink-300"}`}>{count}</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {events ? null : <EventCardsSkeleton count={columns} width={cardWidth} gap={WIDE_GAP} />}

            {events && shown.length === 0 ? (
              // An empty list as a card, with the next step when there is one.
              <View
                className="items-center gap-3 rounded-[22px] bg-white px-8 py-12 dark:bg-ink-800"
                style={CARD_SHADOW}
              >
                <View className={`h-14 w-14 items-center justify-center rounded-2xl ${CIRCLE_TOPIC_COLORS[topic].bg}`}>
                  <Ionicons name="calendar-outline" size={26} color={CIRCLE_TOPIC_COLORS[topic].fg} />
                </View>
                <Text className="font-display text-xl text-ink-900 dark:text-ink-50">
                  {tab === "upcoming" ? t("circles.noUpcomingEvents") : t("circles.noPastEvents")}
                </Text>
                {tab === "upcoming" ? (
                  <Text className="max-w-[420px] text-center text-sm text-ink-400 dark:text-ink-300">
                    {t("circles.noUpcomingHint")}
                  </Text>
                ) : null}
                {tab === "upcoming" && canAddEvent ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/(app)/circles/${circleId}/events/new`, { withAnchor: true })}
                    className="mt-2 h-11 flex-row items-center justify-center gap-1.5 rounded-full bg-primary-500 px-5 web:hover:bg-primary-600"
                  >
                    <Ionicons name="add" size={18} color="#FFFFFF" />
                    <Text className="text-[15px] font-semibold text-white">{t("circles.addEvent")}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <View
              onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
              style={{ flexDirection: "row", flexWrap: "wrap", gap: WIDE_GAP }}
            >
              {cardWidth > 0
                ? shown.map((event) => {
                    const startsAt = new Date(event.starts_at);
                    const going = goingLine(event);
                    return (
                      <Pressable
                        key={event.id}
                        onPress={() => router.push(`/(app)/circles/${circleId}/events/${event.id}`, { withAnchor: true })}
                        style={[{ width: cardWidth }, CARD_SHADOW]}
                        className="flex-row gap-4 rounded-[22px] bg-white p-5 dark:bg-ink-800"
                      >
                        <View
                          className={`h-16 w-[60px] items-center justify-center rounded-xl ${CIRCLE_TOPIC_COLORS[topic].bg}`}
                        >
                          <Text
                            className="text-[11px] font-bold uppercase tracking-wider"
                            style={{ color: CIRCLE_TOPIC_COLORS[topic].fg }}
                          >
                            {format(startsAt, "MMM")}
                          </Text>
                          <Text className="text-2xl font-bold" style={{ color: CIRCLE_TOPIC_COLORS[topic].fg }}>
                            {format(startsAt, "d")}
                          </Text>
                        </View>
                        <View className="flex-1 gap-1">
                          <Text className="font-display text-lg text-ink-900 dark:text-ink-50" numberOfLines={1}>
                            {event.title}
                          </Text>
                          <Text className="text-sm text-ink-700 dark:text-ink-200">{format(startsAt, "EEE · h:mm a")}</Text>
                          {event.location ? (
                            <Text className="text-sm text-ink-400 dark:text-ink-300" numberOfLines={1}>
                              {event.location}
                            </Text>
                          ) : null}
                          {going ? <Text className="text-xs font-medium text-primary-600">{going}</Text> : null}
                        </View>
                      </Pressable>
                    );
                  })
                : null}
            </View>
          </View>
          <MembersPanel circleId={circleId} count={circle.member_count} />
        </View>
      </ScrollView>
    );
  }

  // Phone (manrope-blue): a slim back header, the circle's hero (its people on its
  // colour), a big name, where and how many in Cobalt, the description, Upcoming /
  // Past / Members as wide chips, the events, and Join this circle at the foot.
  const members = <CircleFaces circleId={circleId} topic={topic} />;
  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <BackHeader label={t("design.yourCircles")} onBack={goBack} right={menu} />

      <RefreshableScrollView
        refreshing={isRefetching}
        onRefresh={refetch}
        className="flex-1"
        contentContainerClassName="gap-4 px-5 pb-10 pt-2"
      >
        {members}

        <View className="gap-2">
          <Headline>{circle.name}</Headline>
          <Pressable onPress={openMembers} accessibilityRole="button" className="flex-row items-center gap-1.5 self-start">
            <Ionicons name="location-outline" size={16} color={PRIMARY} />
            <Text className="text-sm font-bold text-primary-500 dark:text-primary-400">
              {[[circle.city, circle.state].filter(Boolean).join(", "), t("circles.membersCount", { count: circle.member_count })]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </Pressable>
        </View>

        {circle.description ? (
          <Text className="text-base leading-6 text-ink-400 dark:text-ink-300">{circle.description}</Text>
        ) : null}

        <View className="flex-row gap-2">
          {(["upcoming", "past"] as const).map((value) => {
            const selected = tab === value;
            const count = events?.[value].length ?? 0;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                aria-pressed={selected}
                onPress={() => setTab(value)}
                className={`h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full ${
                  selected ? "bg-primary-500" : "bg-white dark:bg-ink-800"
                }`}
              >
                <Text className={`text-sm font-bold ${selected ? "text-white" : "text-ink-900 dark:text-ink-50"}`}>
                  {t(`circles.${value}`)}
                </Text>
                {count > 0 ? (
                  <Text className={`text-sm font-bold ${selected ? "text-white/80" : "text-ink-400 dark:text-ink-300"}`}>{count}</Text>
                ) : null}
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={openMembers}
            className="h-11 flex-1 items-center justify-center rounded-full bg-white dark:bg-ink-800"
          >
            <Text className="text-sm font-bold text-ink-900 dark:text-ink-50">{t("circles.members")}</Text>
          </Pressable>
        </View>

        {isJoined ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/(app)/chat/circle/${circleId}`, { withAnchor: true })}
            className="h-12 flex-row items-center justify-center gap-1.5 rounded-2xl bg-primary-100 dark:bg-ink-800"
          >
            <Ionicons name="megaphone-outline" size={18} color={PRIMARY} />
            <Text className="text-[15px] font-bold text-primary-500 dark:text-primary-400">{t("circles.announcements")}</Text>
          </Pressable>
        ) : null}

        {canAddEvent ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/(app)/circles/${circleId}/events/new`, { withAnchor: true })}
            className="h-12 flex-row items-center justify-center gap-1.5 rounded-2xl bg-primary-100 dark:bg-ink-800"
          >
            <Ionicons name="add" size={18} color={PRIMARY} />
            <Text className="text-[15px] font-bold text-primary-500 dark:text-primary-400">{t("circles.addEvent")}</Text>
          </Pressable>
        ) : null}

        {events ? null : <RowsSkeleton rows={3} avatar={48} />}

        {events && shown.length === 0 ? (
          <Text className="text-base text-ink-700 dark:text-ink-200">
            {tab === "upcoming" ? t("circles.noUpcomingEvents") : t("circles.noPastEvents")}
          </Text>
        ) : null}

        {shown.map((event) => {
          const startsAt = new Date(event.starts_at);
          const going = goingLine(event);
          return (
            <Pressable
              key={event.id}
              onPress={() => router.push(`/(app)/circles/${circleId}/events/${event.id}`, { withAnchor: true })}
              className="flex-row items-center gap-4 rounded-[20px] bg-white p-3 dark:bg-ink-800"
              style={CARD_SHADOW}
            >
              <DateTile month={format(startsAt, "MMM")} day={format(startsAt, "d")} />
              <View className="flex-1 gap-0.5">
                <Text className="text-base font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
                  {event.title}
                </Text>
                <Text className="text-[13px] text-ink-700 dark:text-ink-200">{format(startsAt, "EEE · h:mm a")}</Text>
                {event.location ? (
                  <Text className="text-[13px] text-ink-400 dark:text-ink-300" numberOfLines={1}>
                    {event.location}
                  </Text>
                ) : null}
                {going ? <Text className="text-xs font-bold text-primary-500 dark:text-primary-400">{going}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </RefreshableScrollView>

      {isJoined ? null : (
        <View className="px-5 pb-3 pt-2">
          <PrimaryButton
            label={t("circles.joinCircle")}
            disabled={joinCircle.isPending}
            onPress={() => joinCircle.mutate(circleId)}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

// The circle's hero: a few of its members on its colour, with its topic as a chip.
function CircleFaces({ circleId, topic }: { circleId: string; topic: CircleTopic }) {
  const { t } = useTranslation();
  const { data: members } = useCircleMembers(circleId, 5);
  return <Hero topic={topic} faces={members} chip={t(`constants.circleTopics.${topic}`)} height={180} />;
}
