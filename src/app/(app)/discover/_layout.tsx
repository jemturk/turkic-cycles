import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { AppHeader } from "@/components/AppHeader";
import { DiscoverFiltersButton } from "@/components/DiscoverFilters";
import { useStackScreenOptions } from "@/hooks/useStackScreenOptions";
import { useWideLayout } from "@/hooks/useWideLayout";

// A page reached directly (a link from another tab, a notification, a deep link) still
// has the Discover page under it, so its back button goes up to it rather than to
// whichever tab came before.
export const unstable_settings = { anchor: "index" };

export default function DiscoverLayout() {
  const { t } = useTranslation();
  const wide = useWideLayout();
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      {/* Desktop web draws its own large title row instead. */}
      <Stack.Screen
        name="index"
        options={{
          headerShown: !wide,
          title: t("tabs.discover"),
          header: () => (
            <AppHeader title={t("tabs.discover")} action={<DiscoverFiltersButton filtersHref="/(app)/discover/filters" />} />
          ),
        }}
      />
      <Stack.Screen name="filters" />
      <Stack.Screen name="swipe" />
    </Stack>
  );
}
