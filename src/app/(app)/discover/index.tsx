import { useState } from "react";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { DiscoverDeck } from "@/components/DiscoverDeck";
import { RefreshableScrollView } from "@/components/RefreshableScrollView";
import { useWideLayout } from "@/hooks/useWideLayout";
import { useSession } from "@/hooks/useSession";
import { useDiscoverCandidates } from "@/hooks/useDiscover";
import { useOtherUserVerificationStatus } from "@/hooks/useVerification";
import { useSearchOverlay } from "@/stores/searchOverlay";
import { Avatar } from "@/components/Avatar";
import { AppHeader } from "@/components/AppHeader";
import { AppMark } from "@/components/AppMark";
import { Chip } from "@/components/Chip";
import { cardLocation } from "@/components/DiscoverCardView";
import { Headline, PRIMARY, SectionHeading } from "@/components/design";
import { CARD_SHADOW, PHOTO_FADE_MS } from "@/theme/surfaces";
import type { DiscoverCandidate } from "@/api/discover";
import type { ConnectionType } from "@/constants/connectionTypes";

const FILTERS = "/(app)/discover/filters";
const SWIPE = "/(app)/discover/swipe";

// The "I'm here for" chips group the fine-grained connection types into the three
// the browse feed offers. "all" means no filter.
const GROUPS = ["all", "mentorship", "friends", "dating"] as const;
type Group = (typeof GROUPS)[number];
const GROUP_TYPES: Record<Exclude<Group, "all">, ConnectionType[]> = {
  mentorship: ["business_mentor", "academic_mentor", "spiritual_mentor"],
  friends: ["friend"],
  dating: ["romantic"],
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Global Discover: anyone who's discoverable, not just your circles' members. Who
// shows up, and in what order, is decided server-side (list_global_discover_candidates).
export default function GlobalDiscover() {
  const { t } = useTranslation();
  const wide = useWideLayout();

  // Desktop web keeps the card grid (DiscoverDeck -> DiscoverGrid).
  if (wide) {
    const openProfile = (userId: string) => router.replace(`/(app)/user/${userId}?fromDiscover=true`);
    return (
      <View className="flex-1 gap-5 bg-primary-50 px-20 pt-9 dark:bg-ink-950">
        <Text className="font-display text-4xl text-ink-900 dark:text-ink-50">{t("tabs.discover")}</Text>
        <DiscoverDeck circleId={null} emptyLabel={t("discover.globalEmpty")} filtersHref={FILTERS} onOpenProfile={openProfile} />
      </View>
    );
  }

  return <DiscoverFeed />;
}

// Phone (Option B): a browse feed -- headline, search, "I'm here for" chips and a
// "People to know" card -- that opens the full-screen swipe deck (discover/swipe),
// where the left/right/up/down gestures live. Browsing and swiping are separate
// surfaces, so the feed can scroll without fighting the deck's vertical gestures.
function DiscoverFeed() {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: candidates, refetch, isRefetching, isLoading } = useDiscoverCandidates(null, userId);
  const openSearch = useSearchOverlay((s) => s.setOpen);
  const [group, setGroup] = useState<Group>("all");

  const shown = (candidates ?? []).filter(
    (c) => group === "all" || c.connectionTypes.some((ct) => GROUP_TYPES[group].includes(ct))
  );
  const people = shown.slice(0, 3);
  const goToDeck = () => router.push(SWIPE);
  const openProfile = (userId: string) => router.push(`/(app)/user/${userId}?fromDiscover=true`);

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
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("connections.saved")}
                  hitSlop={8}
                  onPress={() => router.push("/(app)/connections?tab=saved")}
                >
                  <Ionicons name="bookmark-outline" size={24} color={PRIMARY} />
                </Pressable>
              }
            />
          ),
        }}
      />
      <RefreshableScrollView
        refreshing={isRefetching}
        onRefresh={refetch}
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pb-10 pt-3"
      >
        <View className="gap-1">
          <Headline>{t("design.discoverHeadline")}</Headline>
          <Text className="text-base text-ink-400 dark:text-ink-300">{t("design.discoverSub")}</Text>
        </View>

        {/* Opens the global search overlay (names, interests, cities). */}
        <Pressable
          accessibilityRole="search"
          onPress={() => openSearch(true)}
          className="flex-row items-center gap-2 rounded-full border border-[#E8E6E0] bg-white px-4 py-3 dark:border-ink-700 dark:bg-ink-800"
        >
          <Ionicons name="search-outline" size={18} color="#A0A1AA" />
          <Text className="flex-1 text-base text-ink-400 dark:text-ink-300">{t("design.discoverSearch")}</Text>
          <Ionicons name="options-outline" size={18} color="#A0A1AA" />
        </Pressable>

        <View className="gap-2">
          <Text className="text-sm font-bold text-ink-900 dark:text-ink-50">{t("design.hereFor")}</Text>
          <View className="flex-row flex-wrap gap-2">
            {GROUPS.map((g) => (
              <Chip key={g} label={t(`design.hereFor${cap(g)}`)} selected={group === g} onPress={() => setGroup(g)} />
            ))}
          </View>
        </View>

        <View className="gap-3">
          <SectionHeading title={t("design.peopleToKnow")} action={t("design.viewAll")} onAction={goToDeck} />
          {isLoading ? (
            <View className="h-80 rounded-[22px] bg-white dark:bg-ink-800" style={CARD_SHADOW} />
          ) : people.length > 0 ? (
            <View className="gap-3">
              {people.map((p) => (
                <PeopleToKnowCard key={p.userId} person={p} onOpenProfile={openProfile} />
              ))}
            </View>
          ) : (
            <View className="items-center rounded-[22px] bg-white px-6 py-12 dark:bg-ink-800" style={CARD_SHADOW}>
              <Text className="text-center text-base text-ink-400 dark:text-ink-300">{t("design.noOneYet")}</Text>
            </View>
          )}
        </View>

        {/* The reciprocal prompt: offer mentorship / have something to give. */}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(app)/me")}
          className="flex-row items-center justify-between gap-3 rounded-[22px] bg-primary-100 px-5 py-4 dark:bg-ink-800 web:hover:opacity-95"
        >
          <View className="flex-1">
            <Text className="font-display text-base text-ink-900 dark:text-ink-50">{t("design.shareTitle")}</Text>
            <Text className="mt-0.5 text-sm text-ink-700 dark:text-ink-200">{t("design.shareBody")}</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color={PRIMARY} />
        </Pressable>
      </RefreshableScrollView>
    </SafeAreaView>
  );
}

// A "People to know" card: a cover-photo band (with a Verified chip), then a white
// info section with what they're open to, their name, what they do, where, and a Meet
// button -- the whole card opens that person's profile. (Photo-led, Figma Discover.)
function PeopleToKnowCard({
  person,
  onOpenProfile,
}: {
  person: DiscoverCandidate;
  onOpenProfile: (userId: string) => void;
}) {
  const { t } = useTranslation();
  const { data: verification } = useOtherUserVerificationStatus(person.userId);
  const verified = verification === "verified";
  const primary = person.connectionTypes[0];
  const openLabel = primary ? `${t("design.openTo")} ${t(`constants.connectionTypes.${primary}`)}`.toUpperCase() : null;
  const first = person.displayName.split(" ")[0];
  const place = cardLocation(person);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpenProfile(person.userId)}
      className="overflow-hidden rounded-[22px] bg-white dark:bg-ink-800 web:hover:opacity-95"
      style={CARD_SHADOW}
    >
      <View className="h-56 bg-primary-100 dark:bg-ink-700">
        {person.coverPhotoUrl ? (
          <Image
            source={{ uri: person.coverPhotoUrl }}
            contentFit="cover"
            transition={PHOTO_FADE_MS}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Avatar uri={person.avatarUrl} name={person.displayName} size={96} />
          </View>
        )}
        {verified ? (
          <View className="absolute bottom-3 left-3 flex-row items-center gap-1 rounded-full bg-white px-3 py-1.5">
            <Ionicons name="checkmark-circle" size={14} color={PRIMARY} />
            <Text className="text-xs font-bold text-ink-900">{t("settings.verification.verified")}</Text>
          </View>
        ) : null}
      </View>
      <View className="gap-1 p-4">
        {openLabel ? (
          <Text className="text-[11px] font-bold uppercase tracking-wider text-primary-500 dark:text-primary-400">
            {openLabel}
          </Text>
        ) : null}
        <Text className="font-display text-[24px] leading-[28px] text-ink-900 dark:text-ink-50" numberOfLines={1}>
          {person.displayName}
        </Text>
        {person.occupation ? (
          <Text className="text-[15px] font-bold text-ink-700 dark:text-ink-200" numberOfLines={1}>
            {person.occupation}
          </Text>
        ) : null}
        <View className="mt-1 flex-row items-center justify-between gap-3">
          {place ? (
            <Text className="flex-1 text-sm text-ink-400 dark:text-ink-300" numberOfLines={1}>
              {place}
            </Text>
          ) : (
            <View className="flex-1" />
          )}
          <View className="flex-row items-center gap-1.5 rounded-full bg-primary-500 px-4 py-2">
            <Text className="text-sm font-bold text-white">{t("design.meet", { name: first })}</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
