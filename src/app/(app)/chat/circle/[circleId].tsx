import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { MessagesSkeleton } from "@/components/Skeleton";
import { MessageText } from "@/components/MessageText";
import { useSession } from "@/hooks/useSession";
import { useCircle, useMyCircleRole } from "@/hooks/useCircles";
import { useCirclePosts, useCreateCirclePost, useMarkCircleRead } from "@/hooks/useCirclePosts";
import { useWideLayout } from "@/hooks/useWideLayout";
import { usePlaceholderColor } from "@/hooks/usePlaceholderColor";
import { CIRCLE_TOPIC_COLORS, CIRCLE_TOPIC_ICONS, type CircleTopic } from "@/constants/circles";
import { haptic } from "@/lib/haptics";
import { showAlert } from "@/lib/alert";

// A circle's announcement feed: a read-only, one-to-many channel its owners and
// moderators post to and every member reads. Reached from the Inbox (a circle row) and
// from the circle page's "Announcements" button. Unlike a 1:1 conversation (chat/
// [matchId].tsx) every post is left-aligned and labelled with its author.
export default function CircleAnnouncements() {
  const insets = useSafeAreaInsets();
  const placeholderColor = usePlaceholderColor();
  const { t } = useTranslation();
  const wide = useWideLayout();
  const { circleId } = useLocalSearchParams<{ circleId: string }>();
  const { session } = useSession();
  const userId = session?.user.id;

  const { data: circle } = useCircle(circleId);
  const { data: posts } = useCirclePosts(circleId);
  const { data: role } = useMyCircleRole(circleId, userId);
  const createPost = useCreateCirclePost(circleId, userId);
  const markRead = useMarkCircleRead(circleId, userId);
  const canPost = role === "owner" || role === "moderator";

  const [draft, setDraft] = useState("");
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Opening the feed clears its unread count for this member (and again whenever the
  // circle changes -- on desktop this screen stays mounted while switching between them).
  useEffect(() => {
    if (circleId && userId) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circleId, userId]);

  const topic = (circle?.topic as CircleTopic) ?? "culture";
  const colors = CIRCLE_TOPIC_COLORS[topic];

  function onPost() {
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    haptic("light");
    createPost.mutate(body, {
      onError: (error) => {
        setDraft(body);
        showAlert(t("circles.postFailed"), error.message);
      },
    });
  }

  return (
    // No top edge on the SafeAreaView: the header pads itself for the status bar, so the
    // header surface runs up behind it, as on the conversation screen. On desktop (wide)
    // this is the right-hand pane of chat/_layout.tsx -- a white card.
    <SafeAreaView
      className={wide ? "flex-1 bg-white dark:bg-ink-800" : "flex-1 bg-primary-50 dark:bg-ink-950"}
      edges={["left", "right"]}
    >
      <View
        className={
          wide
            ? "flex-row items-center gap-3 border-b border-[#E8E6E0] px-6 py-4 dark:border-ink-700"
            : "flex-row items-center gap-3 bg-primary-50 px-4 pb-2 dark:bg-ink-950"
        }
        style={wide ? undefined : { paddingTop: insets.top + 10, zIndex: 1 }}
      >
        {/* Not router.back(): the feed can be reached from outside its own stack (the
            circle page, a deep link), so Back goes to the Inbox explicitly. On desktop
            the list is always beside it (chat/_layout.tsx), so there's no button. */}
        {wide ? null : (
          <Pressable accessibilityLabel={t("common.back")} hitSlop={8} onPress={() => router.replace("/(app)/chat")}>
            <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
          </Pressable>
        )}
        <Pressable
          className="flex-1 flex-row items-center gap-3"
          accessibilityRole="button"
          onPress={() => router.push(`/(app)/circles/${circleId}`, { withAnchor: true })}
        >
          <View className={`h-10 w-10 items-center justify-center rounded-full ${colors.bg}`}>
            <Ionicons name={CIRCLE_TOPIC_ICONS[topic]} size={20} color={colors.fg} />
          </View>
          <View className="flex-1">
            <Text className="font-display text-lg text-ink-900 dark:text-ink-50" numberOfLines={1}>
              {circle?.name ?? t("tabs.circles")}
            </Text>
            <Text className="-mt-0.5 text-xs text-ink-400 dark:text-ink-300">{t("circles.announcements")}</Text>
          </View>
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          className={wide ? "flex-1 bg-[#FBFAF7] px-6 pt-5 dark:bg-ink-900" : "flex-1 bg-primary-50 px-4 pt-3 dark:bg-ink-950"}
          contentContainerClassName="grow gap-3 pb-4"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          showsVerticalScrollIndicator={false}
        >
          {!posts ? (
            <MessagesSkeleton />
          ) : posts.length === 0 ? (
            <EmptyState
              icon="megaphone-outline"
              label={canPost ? t("circles.announcementsEmptyHost") : t("circles.announcementsEmpty")}
              className="py-20"
            />
          ) : (
            posts.map((post) => {
              const mine = post.author_id === userId;
              return (
                <View
                  key={post.id}
                  className="gap-2 rounded-[20px] bg-white p-4 dark:bg-ink-800"
                  style={{
                    shadowColor: "#202126",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.06,
                    shadowRadius: 3,
                    elevation: 1,
                  }}
                >
                  <View className="flex-row items-center gap-2.5">
                    <Avatar uri={post.authorAvatarUrl} name={post.authorName} size={32} />
                    <View className="flex-1">
                      <Text className="text-sm font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
                        {mine ? t("chat.you") : post.authorName || t("common.member")}
                      </Text>
                      <Text className="text-[11px] text-ink-400 dark:text-ink-300">
                        {format(new Date(post.created_at), "MMM d · h:mm a")}
                      </Text>
                    </View>
                  </View>
                  <MessageText body={post.body} color="#202126" />
                </View>
              );
            })
          )}
        </ScrollView>

        {canPost ? (
          <View className={wide ? "px-6 py-4" : "px-4 pb-4 pt-2"}>
            <View className="flex-row items-center gap-2 rounded-full bg-white py-2 pl-5 pr-2 dark:bg-ink-800">
              <TextInput
                className="flex-1 text-base text-ink-900 dark:text-ink-50"
                style={{ outlineStyle: "none", ...(Platform.OS === "ios" ? { lineHeight: 0 } : null) } as never}
                placeholder={t("circles.announcementPlaceholder")}
                placeholderTextColor={placeholderColor}
                value={draft}
                onChangeText={setDraft}
                multiline
                onSubmitEditing={onPost}
              />
              <Pressable
                accessibilityLabel={t("circles.postAnnouncement")}
                disabled={!draft.trim() || createPost.isPending}
                className={`h-11 w-11 items-center justify-center rounded-full bg-primary-500 ${draft.trim() && !createPost.isPending ? "" : "opacity-40"}`}
                onPress={onPost}
              >
                <Ionicons name="arrow-up" size={20} color="white" />
              </Pressable>
            </View>
          </View>
        ) : (
          <View className={wide ? "border-t border-[#E8E6E0] px-6 py-3 dark:border-ink-700" : "px-4 pb-4 pt-2"}>
            <Text className="text-center text-xs text-ink-400 dark:text-ink-300">{t("circles.membersReadOnly")}</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
