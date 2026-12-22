import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";

import { DiscoverDeck } from "@/components/DiscoverDeck";
import { BackHeader } from "@/components/design";

const FILTERS = "/(app)/discover/filters";

// The full-screen swipe deck, reached from the Discover browse feed (discover/index).
// Option B of the "browse vs. swipe" split: the feed is for browsing with context,
// this is the focused decision surface where all four gestures work (left/right =
// pass/like, up = skip, down = go back -- see DiscoverDeck).
export default function DiscoverSwipe() {
  const { t } = useTranslation();
  const openProfile = (userId: string) => router.push(`/(app)/user/${userId}?fromDiscover=true`);
  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <BackHeader label={t("design.peopleToKnow")} />
      <View className="flex-1 px-4 pb-4">
        <DiscoverDeck
          circleId={null}
          emptyLabel={t("discover.globalEmpty")}
          filtersHref={FILTERS}
          onOpenProfile={openProfile}
        />
      </View>
    </SafeAreaView>
  );
}
