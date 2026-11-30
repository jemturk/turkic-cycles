import { Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { format } from "date-fns";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { useSession } from "@/hooks/useSession";
import {
  useCircle,
  useCircleEvent,
  useEventAttendees,
  useJoinCircle,
  useDeleteCircleEvent,
  useMyCircleMemberships,
  useMyCircleRole,
  useMyRsvp,
  useUpsertRsvp,
} from "@/hooks/useCircles";
import {
  CIRCLE_TOPIC_COLORS,
  CIRCLE_TOPIC_ICONS,
  RSVP_STATUSES,
  type CircleTopic,
  type RsvpStatus,
} from "@/constants/circles";
import { SingleSelectChips } from "@/components/SingleSelectChips";
import { Avatar } from "@/components/Avatar";
import { CirclePageSkeleton } from "@/components/CircleHeader";
import { useWideLayout } from "@/hooks/useWideLayout";
import { goUp } from "@/lib/goUp";
import { CARD_SHADOW } from "@/theme/surfaces";
import { confirmAlert, showAlert } from "@/lib/alert";
import { CardSkeleton, SkeletonPulse } from "@/components/Skeleton";
import { BackHeader, PRIMARY, Headline, HeaderIcon, Hero } from "@/components/design";

export default function CircleEventDetail() {
  const { t } = useTranslation();
  const { circleId, eventId } = useLocalSearchParams<{ circleId: string; eventId: string }>();
  const { session } = useSession();
  const userId = session?.user.id;

  // Up to the event's circle (goUp), however the event was opened.
  function goBack() {
    goUp(`/(app)/circles/${circleId}`);
  }

  const { data: circle, isLoading: circleLoading } = useCircle(circleId);
  const { data: memberships } = useMyCircleMemberships(userId);
  const { data: event, isLoading: eventLoading } = useCircleEvent(eventId);
  const { data: rsvp } = useMyRsvp(event?.id, userId);
  const { data: attendees } = useEventAttendees(event?.id);
  const joinCircle = useJoinCircle(userId);
  const upsertRsvp = useUpsertRsvp(event?.id, userId);
  const { data: role } = useMyCircleRole(circleId, userId);
  const deleteEvent = useDeleteCircleEvent(circleId);
  const wide = useWideLayout();

  if (!circle) return circleLoading ? <CirclePageSkeleton onBack={goBack} wide={wide} /> : null;

  // The circle's owner and moderators (the database checks too, migration 0069). Asks
  // first, saying how many people replied, then goes up to the circle.
  const canDelete = !!event && (role === "owner" || role === "moderator");
  async function confirmDelete() {
    if (!event) return;
    const replies = (event.going_count ?? 0) + (event.interested_count ?? 0);
    const ok = await confirmAlert(
      t("circles.deleteEventTitle", { title: event.title }),
      replies > 0 ? t("circles.deleteEventBodyReplies", { count: replies }) : t("circles.deleteEventBody"),
      { confirmLabel: t("circles.deleteEvent"), cancelLabel: t("common.cancel"), destructive: true }
    );
    if (!ok) return;
    deleteEvent.mutate(event.id, {
      onSuccess: goBack,
      onError: (error) => showAlert(t("circles.deleteFailed"), error.message),
    });
  }
  const deleteButton = canDelete ? (
    <Pressable
      accessibilityRole="button"
      disabled={deleteEvent.isPending}
      onPress={confirmDelete}
      className="flex-row items-center justify-center gap-2 self-center rounded-full px-4 py-2.5 web:hover:bg-accent-50 dark:web:hover:bg-ink-800"
    >
      <Ionicons name="trash-outline" size={18} color="#C1440E" />
      <Text className="text-sm font-medium text-accent-600">{t("circles.deleteEvent")}</Text>
    </Pressable>
  ) : null;

  const topic = circle.topic as CircleTopic;
  const isJoined = (memberships ?? []).includes(circle.id);
  const location = [circle.city, circle.state, circle.country].filter(Boolean).join(", ");

  // Once the event is over (its end, or two hours after the start when it has none),
  // there's nothing to reply to: a line saying so, with the reply you gave, in place of
  // the RSVP chips.
  const ended =
    !!event &&
    (event.ends_at ? new Date(event.ends_at) : new Date(new Date(event.starts_at).getTime() + 2 * 60 * 60 * 1000)) <
      new Date();
  const rsvpChips = ended ? (
    <View className="flex-row items-center gap-2">
      <Ionicons name="checkmark-done-outline" size={18} color="#A0A1AA" />
      <Text className="flex-1 text-sm text-ink-700 dark:text-ink-200">
        {[
          t("circles.eventEnded"),
          rsvp?.status === "going" || rsvp?.status === "interested" ? t(`circles.eventEndedYou.${rsvp.status}`) : null,
        ]
          .filter(Boolean)
          .join(" ")}
      </Text>
    </View>
  ) : (
    <SingleSelectChips
      label={t("circles.rsvpLabel")}
      options={RSVP_STATUSES.map((s) => ({ value: s.value, label: t(`circles.rsvp.${s.value}`) }))}
      // event_rsvps.status is a text+check column (project convention, no
      // native Postgres enum), so the generated type is plain `string`;
      // the check constraint guarantees it's actually one of the 3 values.
      value={rsvp?.status as RsvpStatus | undefined}
      onChange={(status) => upsertRsvp.mutate(status)}
    />
  );

  // Who is going and who is interested, each a white card of photos (hidden when
  // empty), or one card inviting a first reply when no one has. "Not going" is private.
  const groups = [
    { key: "going", label: t("circles.attendeesGoing"), people: attendees?.going ?? [] },
    { key: "interested", label: t("circles.attendeesInterested"), people: attendees?.interested ?? [] },
  ].filter((group) => group.people.length > 0);
  // Loading (the event, then who's coming): a placeholder card.
  const placeholderCard = (lines: number) => (
    <SkeletonPulse>
      <CardSkeleton lines={lines} />
    </SkeletonPulse>
  );
  const attendeeCards =
    eventLoading || (event && !attendees) ? placeholderCard(2) : !event || !attendees ? null : groups.length === 0 ? (
      <View className="flex-row items-center gap-3 rounded-[22px] bg-white p-5 dark:bg-ink-800" style={CARD_SHADOW}>
        <Ionicons name="people-outline" size={20} color="#A0A1AA" />
        <Text className="flex-1 text-sm text-ink-700 dark:text-ink-200">{t(ended ? "circles.noRsvpsEnded" : "circles.noRsvpsYet")}</Text>
      </View>
    ) : (
      groups.map((group) => (
        <View key={group.key} className="gap-3 rounded-[22px] bg-white p-5 dark:bg-ink-800" style={CARD_SHADOW}>
          <Text className="text-sm font-medium text-ink-700 dark:text-ink-200">
            {group.label} · {group.people.length}
          </Text>
          <View className="flex-row flex-wrap gap-4">
            {group.people.map((person) => (
              <Pressable
                key={person.userId}
                className="items-center gap-1"
                style={{ width: 56 }}
                onPress={() => router.push(`/(app)/user/${person.userId}`)}
              >
                <Avatar uri={person.avatarUrl} name={person.displayName} size={48} />
                <Text className="text-xs text-ink-700 dark:text-ink-200" numberOfLines={1}>
                  {person.displayName || t("common.member")}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))
    );

  // Desktop web: a large title row like the circle's own page, the event on the
  // left (a date tile in the circle's topic colors, when and where, the
  // description, RSVP) and on the right the circle (Join), then who is going and interested.
  if (wide) {
    const colors = CIRCLE_TOPIC_COLORS[topic];
    const startsAt = event ? new Date(event.starts_at) : null;
    return (
      <ScrollView
        className="flex-1 bg-primary-50 dark:bg-ink-950"
        contentContainerClassName="gap-6 px-20 pb-10 pt-9"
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
          <View className={`h-14 w-14 items-center justify-center rounded-2xl ${colors.bg}`}>
            <Ionicons name={CIRCLE_TOPIC_ICONS[topic]} size={26} color={colors.fg} />
          </View>
          <View className="flex-1 gap-1">
            <Text className="font-display text-4xl text-ink-900 dark:text-ink-50" numberOfLines={1}>
              {event?.title ?? circle.name}
            </Text>
            <Text className="text-sm text-ink-400 dark:text-ink-300">{circle.name}</Text>
          </View>
        </View>

        <View className="flex-row items-start gap-6">
          <View className="max-w-[720px] flex-1 gap-4">
            {event && startsAt ? (
              <View className="gap-5 rounded-[22px] bg-white p-6 dark:bg-ink-800" style={CARD_SHADOW}>
                <View className="flex-row items-center gap-5">
                  <View className={`h-[76px] w-[72px] items-center justify-center rounded-2xl ${colors.bg}`}>
                    <Text className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.fg }}>
                      {format(startsAt, "MMM")}
                    </Text>
                    <Text className="text-3xl font-bold" style={{ color: colors.fg }}>
                      {format(startsAt, "d")}
                    </Text>
                  </View>
                  <View className="flex-1 gap-2">
                    <View className="flex-row items-center gap-2">
                      <Ionicons name="time-outline" size={18} color="#44454D" />
                      <Text className="text-base text-ink-900 dark:text-ink-50">
                        {format(startsAt, "EEEE, MMMM d · h:mm a")}
                      </Text>
                    </View>
                    {event.location ? (
                      <View className="flex-row items-center gap-2">
                        <Ionicons name="location-outline" size={18} color="#44454D" />
                        <Text className="text-base text-ink-900 dark:text-ink-50">{event.location}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                {event.description ? (
                  <Text className="text-base text-ink-700 dark:text-ink-200">{event.description}</Text>
                ) : null}
                <View className="border-t border-[#E8E6E0] pt-4 dark:border-ink-700">{rsvpChips}</View>
              </View>
            ) : eventLoading ? (
              placeholderCard(4)
            ) : null}
          </View>

          <View className="w-[360px] gap-4">
            <View className="gap-4 rounded-[22px] bg-white p-5 dark:bg-ink-800" style={CARD_SHADOW}>
              <View className="flex-row items-center gap-3">
                <View className={`h-11 w-11 items-center justify-center rounded-[14px] ${colors.bg}`}>
                  <Ionicons name={CIRCLE_TOPIC_ICONS[topic]} size={20} color={colors.fg} />
                </View>
                <View className="flex-1">
                  <Text className="font-display text-xl text-ink-900 dark:text-ink-50" numberOfLines={1}>
                    {circle.name}
                  </Text>
                  <Text className="text-[13px] text-ink-400 dark:text-ink-300" numberOfLines={1}>
                    {[t("circles.membersCount", { count: circle.member_count }), location].filter(Boolean).join(" · ")}
                  </Text>
                </View>
              </View>
              {circle.description ? (
                <Text className="text-sm text-ink-700 dark:text-ink-200">{circle.description}</Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                disabled={isJoined || joinCircle.isPending}
                onPress={() => {
                  // Joined is a status, not a button: leaving is in the circle page's ⋯ menu.
                  if (!isJoined) joinCircle.mutate(circle.id);
                }}
                className={`h-11 flex-row items-center justify-center gap-1.5 rounded-2xl ${
                  isJoined
                    ? "border border-primary-100 web:hover:bg-primary-100/40 dark:border-ink-700"
                    : "bg-primary-500 web:hover:bg-primary-600"
                }`}
              >
                {isJoined ? <Ionicons name="checkmark" size={18} color="#0D7A52" /> : null}
                <Text className={`font-semibold ${isJoined ? "text-primary-600 dark:text-primary-400" : "text-white"}`}>
                  {isJoined ? t("circles.joined") : t("circles.join")}
                </Text>
              </Pressable>
            </View>

            {attendeeCards}
            {deleteButton}
          </View>
        </View>
      </ScrollView>
    );
  }

  // Phone (manrope-blue): "The plan" -- the hero (who's going, on the circle's
  // colour), the title and its circle, when and where, the description, "A few
  // friendly faces", a nudge to share the plan, and the RSVP buttons at the foot.
  const going = attendees?.going ?? [];
  const interested = attendees?.interested ?? [];
  const faces = going.slice(0, 3);
  const startsAtPhone = event ? new Date(event.starts_at) : null;
  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <BackHeader
        label={t("design.thePlan")}
        onBack={goBack}
        right={
          canDelete ? <HeaderIcon name="trash-outline" label={t("circles.deleteEvent")} onPress={confirmDelete} /> : null
        }
      />

      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-5 pb-8 pt-2">
        <Hero topic={topic} faces={going.length > 0 ? going : undefined} chip={t(`constants.circleTopics.${topic}`)} height={180} />

        {event && startsAtPhone ? (
          <>
            <View className="gap-1.5">
              <Headline>{event.title}</Headline>
              <View className="flex-row items-center gap-3">
                <Pressable onPress={goBack} accessibilityRole="link">
                  <Text className="text-[15px] font-bold text-primary-500 dark:text-primary-400">
                    {t("design.withCircle", { name: circle.name })}
                  </Text>
                </Pressable>
                {isJoined ? null : (
                  <Pressable
                    accessibilityRole="button"
                    disabled={joinCircle.isPending}
                    onPress={() => joinCircle.mutate(circle.id)}
                    className="h-8 justify-center rounded-full bg-primary-100 px-3 dark:bg-ink-800"
                  >
                    <Text className="text-xs font-bold text-primary-500 dark:text-primary-400">{t("circles.join")}</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View className="gap-3">
              <View className="flex-row items-center gap-3">
                <Ionicons name="calendar-outline" size={20} color={PRIMARY} />
                <Text className="flex-1 text-base font-bold text-ink-900 dark:text-ink-50">
                  {format(startsAtPhone, "EEEE, MMM d · h:mm a")}
                </Text>
              </View>
              {event.location ? (
                <View className="flex-row items-center gap-3">
                  <Ionicons name="location-outline" size={20} color={PRIMARY} />
                  <Text className="flex-1 text-base text-ink-900 dark:text-ink-50">{event.location}</Text>
                </View>
              ) : null}
            </View>

            {event.description ? (
              <Text className="text-base leading-6 text-ink-400 dark:text-ink-300">{event.description}</Text>
            ) : null}

            <View className="gap-3 pt-1">
              <View className="flex-row items-end justify-between">
                <Text accessibilityRole="header" className="font-display text-[22px] leading-[28px] text-ink-900 dark:text-ink-50">
                  {t("design.friendlyFaces")}
                </Text>
                {going.length > 0 ? (
                  <Text className="text-sm font-bold text-primary-500 dark:text-primary-400">
                    {t("circles.goingCount", { count: going.length })}
                  </Text>
                ) : null}
              </View>
              {attendees && going.length + interested.length === 0 ? (
                <Text className="text-sm text-ink-400 dark:text-ink-300">
                  {t(ended ? "circles.noRsvpsEnded" : "circles.noRsvpsYet")}
                </Text>
              ) : (
                <View className="flex-row items-center gap-2">
                  {faces.map((person) => (
                    <Pressable key={person.userId} onPress={() => router.push(`/(app)/user/${person.userId}`)}>
                      <Avatar uri={person.avatarUrl} name={person.displayName} size={54} />
                    </Pressable>
                  ))}
                  {going.length > faces.length ? (
                    <View className="h-[54px] w-[54px] items-center justify-center rounded-full bg-primary-100 dark:bg-ink-800">
                      <Text className="text-sm font-bold text-primary-500 dark:text-primary-400">+{going.length - faces.length}</Text>
                    </View>
                  ) : null}
                  {interested.length > 0 ? (
                    <Text className="ml-2 text-[13px] text-ink-400 dark:text-ink-300">
                      {t("circles.interestedCount", { count: interested.length })}
                    </Text>
                  ) : null}
                </View>
              )}
            </View>

            {ended ? null : (
              <Pressable
                onPress={() => router.push("/(app)/settings/safety/share-plans", { withAnchor: true })}
                className="flex-row items-center gap-3 rounded-[20px] bg-primary-100 p-4 dark:bg-ink-800"
              >
                <Ionicons name="shield-checkmark-outline" size={22} color={PRIMARY} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-[15px] font-bold text-primary-500 dark:text-primary-400">{t("design.planWorthSharing")}</Text>
                  <Text className="text-[13px] text-primary-500/80 dark:text-primary-400">{t("design.planWorthSharingBody")}</Text>
                </View>
              </Pressable>
            )}
          </>
        ) : eventLoading ? (
          placeholderCard(4)
        ) : null}
      </ScrollView>

      {event ? (
        <View className="px-5 pb-3 pt-2">
          {ended ? (
            rsvpChips
          ) : (
            <View className="flex-row gap-2.5">
              {RSVP_STATUSES.map((status) => {
                const on = rsvp?.status === status.value;
                return (
                  <Pressable
                    key={status.value}
                    accessibilityRole="radio"
                    aria-checked={on}
                    onPress={() => upsertRsvp.mutate(status.value)}
                    className={`h-14 flex-1 items-center justify-center rounded-2xl ${
                      on ? "bg-primary-500" : "border border-ink-100 bg-white dark:border-ink-700 dark:bg-ink-800"
                    }`}
                  >
                    <Text className={`text-[15px] font-bold ${on ? "text-white" : "text-ink-700 dark:text-ink-200"}`}>
                      {t(`circles.rsvp.${status.value}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
