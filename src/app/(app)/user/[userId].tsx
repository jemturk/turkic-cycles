import { useRef, useState } from "react";
import { Pressable, ScrollView, View, type ViewInstance } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { useSession } from "@/hooks/useSession";
import { useMyProfile } from "@/hooks/useProfile";
import { useMyConnectionTypes } from "@/hooks/useOnboarding";
import { useOriginCountriesWithConsent, useRecordSwipe } from "@/hooks/useDiscover";
import { useOtherUserVerificationStatus } from "@/hooks/useVerification";
import { useProfilePhotos } from "@/hooks/useGallery";
import { useBlockUser } from "@/hooks/useSettings";
import { ProfileView } from "@/components/ProfileView";
import { MatchCelebrationModal, type MatchedPerson } from "@/components/MatchCelebrationModal";
import { SwipeButton } from "@/components/SwipeButton";
import { BackHeader, PrimaryButton } from "@/components/design";
import { useWideLayout } from "@/hooks/useWideLayout";
import { useRemoveConnection } from "@/hooks/useChat";
import { confirmAlert, showAlert } from "@/lib/alert";
import { explainSwipeFailure } from "@/lib/swipeFailure";
import { haptic } from "@/lib/haptics";
import { BrokenLinkIcon } from "@/components/BrokenLinkIcon";
import { ProfileSkeleton } from "@/components/Skeleton";
import { PopoverMenu } from "@/components/PopoverMenu";

export default function OtherProfile() {
  const { t } = useTranslation();
  const { userId, circleId, fromDiscover, matchId } = useLocalSearchParams<{
    userId: string;
    circleId?: string;
    fromDiscover?: string;
    matchId?: string;
  }>();
  const { session } = useSession();

  const { data: profile, isLoading: profileLoading } = useMyProfile(userId);
  const { data: connectionTypes, isLoading: connectionTypesLoading } = useMyConnectionTypes(userId);
  const { data: originCountries, isLoading: originCountriesLoading } = useOriginCountriesWithConsent(userId);
  const { data: verificationStatus, isLoading: verificationLoading } = useOtherUserVerificationStatus(userId);
  // Only to know when the gallery has loaded -- ProfileView reads the same cached query.
  const { isLoading: photosLoading } = useProfilePhotos(userId);
  // Everything the profile shows, not just the profile row: each of these adds a
  // section (gallery, tags, badge) when it lands, so drawing before all of them
  // were in made the page shift several times as it filled in.
  const loading =
    profileLoading || connectionTypesLoading || originCountriesLoading || verificationLoading || photosLoading;
  // No circleId = opened from the global Discover tab, so swipes go to that scope.
  const recordSwipe = useRecordSwipe(circleId ?? null, session?.user.id);
  const blockUser = useBlockUser(session?.user.id);
  const removeConnection = useRemoveConnection(session?.user.id);
  const [matched, setMatched] = useState<MatchedPerson | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<ViewInstance>(null);

  const showSwipeActions = fromDiscover === "true";
  const wide = useWideLayout();

  function onSwipe(action: "like" | "pass") {
    haptic(action === "like" ? "medium" : "light");
    recordSwipe.mutate(
      { targetId: userId, action },
      {
        onSuccess: (isMatch) => {
          if (isMatch) {
            setMatched({ name: profile?.display_name ?? t("discover.them"), avatarUrl: profile?.avatar_url });
          } else {
            router.back();
          }
        },
        onError: (error) => void explainSwipeFailure(error),
      }
    );
  }

  // Blocks after a confirm, saying what it does and that it can be undone.
  async function onBlock() {
    setMoreOpen(false);
    const name = profile?.display_name || t("common.member");
    const confirmed = await confirmAlert(t("discover.blockTitle", { name }), t("discover.blockBody", { place: `${t("tabs.settings")} › ${t("settings.blockedUsers")}` }), {
      confirmLabel: t("discover.block"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    });
    if (!confirmed) return;
    blockUser.mutate(userId, {
      onSuccess: () => router.back(),
      onError: () => showAlert(t("discover.blockFailed")),
    });
  }

  // Ends the connection without blocking, after a confirm: the chat goes for both.
  async function onRemoveConnection() {
    setMoreOpen(false);
    if (!matchId) return;
    const name = profile?.display_name || t("common.member");
    const confirmed = await confirmAlert(
      t("discover.removeConnectionTitle", { name }),
      t("discover.removeConnectionBody"),
      { confirmLabel: t("discover.removeConnectionConfirm"), cancelLabel: t("common.cancel"), destructive: true }
    );
    if (!confirmed) return;
    removeConnection.mutate(matchId, {
      onSuccess: () => router.replace("/(app)/chat"),
      onError: () => showAlert(t("discover.removeConnectionFailed")),
    });
  }

  // Phone: the profile's quiet text actions, centred at the bottom with dots between,
  // colored as the desktop ⋯ menu: Report and Remove connection in body text, Block in
  // the destructive coral. Remove connection only once you're connected.
  const dot = <Text className="text-sm text-ink-400 dark:text-ink-300" aria-hidden>·</Text>;
  const reportAndBlock = (
    <View className="flex-row flex-wrap items-center justify-center gap-x-2.5 gap-y-2">
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => router.push(`/(app)/report?userId=${userId}`)}
      >
        <Text className="text-sm font-medium text-ink-700 dark:text-ink-200">{t("discover.report")}</Text>
      </Pressable>
      {matchId ? (
        <>
          {dot}
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onRemoveConnection}>
            <Text className="text-sm font-medium text-ink-700 dark:text-ink-200">{t("discover.removeConnection")}</Text>
          </Pressable>
        </>
      ) : null}
      {dot}
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={onBlock}
      >
        <Text className="text-sm font-medium text-accent-600 dark:text-accent-400">{t("discover.block")}</Text>
      </Pressable>
    </View>
  );

  // Desktop web: under the profile card, one row of actions in the cards' shape --
  // Pass / Like (the phone's colors) when opened from Discover, Message once you're
  // connected -- with Report, Remove connection and Block in a ⋯ menu at the end of the row.

  const moreButton = (
    <View ref={moreRef} collapsable={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.more")}
        aria-expanded={moreOpen}
        onPress={() => setMoreOpen((open) => !open)}
        className="h-12 w-12 items-center justify-center rounded-2xl bg-white web:hover:bg-primary-100/40 dark:bg-ink-800 dark:web:hover:bg-ink-700"
      >
        <Ionicons name="ellipsis-horizontal" size={20} color="#44454D" />
      </Pressable>
      <PopoverMenu open={moreOpen} onClose={() => setMoreOpen(false)} anchorRef={moreRef} width={208}>
        <View className="py-1">
          <Pressable
            accessibilityRole="menuitem"
            onPress={() => {
              setMoreOpen(false);
              router.push(`/(app)/report?userId=${userId}`);
            }}
            className="flex-row items-center gap-3 px-4 py-3 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
          >
            <Ionicons name="flag-outline" size={18} color="#44454D" />
            <Text className="text-sm text-ink-900 dark:text-ink-50">{t("discover.report")}</Text>
          </Pressable>
          {matchId ? (
            <Pressable
              accessibilityRole="menuitem"
              onPress={onRemoveConnection}
              className="flex-row items-center gap-3 px-4 py-3 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
            >
              <BrokenLinkIcon />
              <Text className="text-sm text-ink-900 dark:text-ink-50">{t("discover.removeConnection")}</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="menuitem"
            onPress={onBlock}
            className="flex-row items-center gap-3 px-4 py-3 web:hover:bg-accent-50 dark:web:hover:bg-ink-700"
          >
            <Ionicons name="ban-outline" size={18} color="#C1440E" />
            <Text className="text-sm text-accent-600">{t("discover.block")}</Text>
          </Pressable>
        </View>
      </PopoverMenu>
    </View>
  );

  const swipeRow = showSwipeActions ? (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => onSwipe("pass")}
        className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-accent-50 web:hover:bg-accent-100"
      >
        <Ionicons name="close" size={20} color="#C1440E" />
        <Text className="font-semibold text-accent-600">{t("discover.pass")}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => onSwipe("like")}
        className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-accent-500 web:hover:bg-accent-600"
      >
        <Ionicons name="heart" size={18} color="#FFFFFF" />
        <Text className="font-semibold text-white">{t("discover.like")}</Text>
      </Pressable>
    </>
  ) : null;

  const messageRow = matchId ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/(app)/chat/${matchId}`, { withAnchor: true })}
      className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-primary-500 web:hover:bg-primary-600"
    >
      <Ionicons name="chatbubble-outline" size={18} color="#FFFFFF" />
      <Text className="font-semibold text-white">{t("profile.message")}</Text>
    </Pressable>
  ) : null;

  // ⋯ ends the last row; with neither row it stands on its own, at the right.
  const wideActions = (
    <View className="z-10 gap-3">
      {swipeRow ? (
        <View className="flex-row gap-3">
          {swipeRow}
          {messageRow ? null : moreButton}
        </View>
      ) : null}
      {messageRow ? (
        <View className="flex-row gap-3">
          {messageRow}
          {moreButton}
        </View>
      ) : null}
      {swipeRow || messageRow ? null : <View className="flex-row justify-end">{moreButton}</View>}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950">
      {wide ? null : <BackHeader label={t("design.profile")} onBack={() => router.back()} />}
      <ScrollView
        className={wide ? "flex-1 px-20 pt-9" : "flex-1 px-5 pt-2"}
        contentContainerClassName="gap-4 pb-10"
        showsVerticalScrollIndicator={!wide}
      >
        {wide ? (
          <Pressable onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
          </Pressable>
        ) : null}

        {/* Nothing below the back button until all of it has loaded: drawn
            straight away, the buttons sat at the top of an empty screen and then
            jumped down as the profile filled in above them. */}
        {loading || !profile ? (
          loading ? (
            <ProfileSkeleton wide={wide} />
          ) : null
        ) : (
          <>
            <ProfileView
              profile={profile}
              connectionTypes={connectionTypes}
              originCountries={originCountries}
              verificationStatus={verificationStatus}
              sideActions={wide ? wideActions : undefined}
            />
          </>
        )}
        {!wide && !loading && profile ? reportAndBlock : null}
      </ScrollView>

      {/* The action bar at the foot (the Figma's Profile frame): Pass and Say hello from
          Discover, Message once you're connected. */}
      {!wide && !loading && profile && (showSwipeActions || matchId) ? (
        <View className="flex-row gap-3 px-5 pb-3 pt-2">
          {showSwipeActions ? (
            <>
              <SwipeButton action="pass" onPress={() => onSwipe("pass")} />
              <SwipeButton action="like" onPress={() => onSwipe("like")} />
            </>
          ) : (
            <PrimaryButton
              flex
              label={t("profile.message")}
              onPress={() => router.push(`/(app)/chat/${matchId}`, { withAnchor: true })}
            />
          )}
        </View>
      ) : null}

      <MatchCelebrationModal
        matched={matched}
        onDismiss={() => {
          setMatched(null);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}
