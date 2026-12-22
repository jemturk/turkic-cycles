import { Pressable, ScrollView, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { useCircle, useCircleMembers } from "@/hooks/useCircles";
import { Avatar } from "@/components/Avatar";
import { CircleHeader, CirclePageSkeleton } from "@/components/CircleHeader";
import { CIRCLE_TOPIC_COLORS, CIRCLE_TOPIC_ICONS, type CircleTopic } from "@/constants/circles";
import { useWideLayout } from "@/hooks/useWideLayout";
import { goUp } from "@/lib/goUp";
import { CARD_SHADOW } from "@/theme/surfaces";
import { Bone, SkeletonPulse } from "@/components/Skeleton";

// Everyone in a circle. Phones: under the circle's own header, a white card of photos
// in three even columns with each member's city under their name, and Meet members
// pinned at the bottom. Desktop web: a large title row like the circle's page, with
// Meet members in it, over a grid of member cards.
export default function CircleMembers() {
  const { t } = useTranslation();
  const { circleId } = useLocalSearchParams<{ circleId: string }>();
  const insets = useSafeAreaInsets();
  const wide = useWideLayout();
  const { data: circle, isLoading: circleLoading } = useCircle(circleId);
  const { data: members } = useCircleMembers(circleId);

  // Up to the circle (goUp), however the members page was opened.
  function goBack() {
    goUp(`/(app)/circles/${circleId}`);
  }

  if (!circle) return circleLoading ? <CirclePageSkeleton onBack={goBack} wide={wide} /> : null;

  const place = [circle.city, circle.state].filter(Boolean).join(", ");
  const openProfile = (userId: string) => router.replace(`/(app)/user/${userId}`);
  const meetMembers = () => router.push(`/(app)/circles/${circle.id}/discover`, { withAnchor: true });

  if (wide) {
    const topic = circle.topic as CircleTopic;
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
          <View className={`h-14 w-14 items-center justify-center rounded-2xl ${CIRCLE_TOPIC_COLORS[topic].bg}`}>
            <Ionicons name={CIRCLE_TOPIC_ICONS[topic]} size={26} color={CIRCLE_TOPIC_COLORS[topic].fg} />
          </View>
          {/* Meet members right after the title, not pushed to the far edge: a small
              circle's few cards would leave it alone across the screen. */}
          <View className="shrink gap-1">
            <Text className="font-display text-4xl text-ink-900 dark:text-ink-50" numberOfLines={1}>
              {t("circles.members")}
            </Text>
            <Text className="text-sm text-ink-400 dark:text-ink-300" numberOfLines={1}>
              {[circle.name, t("circles.membersCount", { count: circle.member_count }), place].filter(Boolean).join(" · ")}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={meetMembers}
            className="ml-4 h-11 flex-row items-center justify-center gap-1.5 rounded-full bg-primary-500 px-5 web:hover:bg-primary-600"
          >
            <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
            <Text className="text-[15px] font-bold text-white">{t("circles.meetMembers")}</Text>
          </Pressable>
        </View>

        {/* At most five cards to a row: 5 x 184 + 4 gaps of 16. */}
        <View className="flex-row flex-wrap gap-4" style={{ maxWidth: 5 * 184 + 4 * 16 }}>
          {members
            ? members.map((member) => (
                <Pressable
                  key={member.userId}
                  onPress={() => openProfile(member.userId)}
                  className="w-[184px] items-center gap-1 rounded-[22px] bg-white px-3 pb-5 pt-6 web:hover:bg-primary-100/40 dark:bg-ink-800 dark:web:hover:bg-ink-700"
                  style={CARD_SHADOW}
                >
                  <Avatar uri={member.avatarUrl} name={member.displayName} size={96} />
                  <Text className="mt-2 font-display text-base text-ink-900 dark:text-ink-50" numberOfLines={1}>
                    {member.displayName || t("common.member")}
                  </Text>
                  <Text className="text-sm text-ink-400 dark:text-ink-300" numberOfLines={1}>
                    {member.city || " "}
                  </Text>
                </Pressable>
              ))
            : Array.from({ length: 10 }, (_, index) => (
                // Loading: placeholder cards.
                <SkeletonPulse key={index}>
                  <View
                    className="w-[184px] items-center gap-2 rounded-[22px] bg-white px-3 pb-5 pt-6 dark:bg-ink-800"
                    style={CARD_SHADOW}
                  >
                    <Bone className="h-24 w-24 rounded-full" />
                    <Bone className="mt-2 h-4 w-24 rounded-full" />
                    <Bone className="h-3 w-16 rounded-full" />
                  </View>
                </SkeletonPulse>
              ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <CircleHeader
        name={circle.name}
        topic={circle.topic as CircleTopic}
        onBack={goBack}
        subtitle={[
          t("circles.membersCount", { count: circle.member_count }),
          place,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-28 pt-4"
      >
        <View
          className="flex-row flex-wrap rounded-[22px] bg-white px-2 py-4 dark:bg-ink-800"
          style={CARD_SHADOW}
        >
          {members ? null : (
            // Loading: placeholder people.
            <SkeletonPulse style={{ width: "100%", flexDirection: "row", flexWrap: "wrap" }}>
              {Array.from({ length: 6 }, (_, index) => (
                <View key={index} className="items-center gap-2 px-1 py-2" style={{ width: "33.333%" }}>
                  <Bone className="h-16 w-16 rounded-full" />
                  <Bone className="h-3 w-16 rounded-full" />
                </View>
              ))}
            </SkeletonPulse>
          )}
          {(members ?? []).map((member) => (
            <Pressable
              key={member.userId}
              className="items-center gap-1 rounded-xl px-1 py-2 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
              style={{ width: "33.333%" }}
              onPress={() => openProfile(member.userId)}
            >
              <Avatar uri={member.avatarUrl} name={member.displayName} size={64} />
              <Text className="mt-0.5 text-sm font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
                {member.displayName || t("common.member")}
              </Text>
              {member.city ? (
                <Text className="-mt-1 text-xs text-ink-400 dark:text-ink-300" numberOfLines={1}>
                  {member.city}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 bottom-0 px-4"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={meetMembers}
          className="h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-primary-500 web:hover:bg-primary-600"
          style={{
            shadowColor: "#0D7A52",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
            elevation: 4,
          }}
        >
          <Ionicons name="sparkles-outline" size={18} color="#FFFFFF" />
          <Text className="text-base font-bold text-white">{t("circles.meetMembers")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
