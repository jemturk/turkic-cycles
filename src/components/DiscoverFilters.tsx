import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/EmptyState";
import { Text } from "@/components/Text";
import { useSession } from "@/hooks/useSession";
import { useHasDiscoverFilters } from "@/hooks/useSettings";

// Discover's filters are the matching preferences, also in Settings. These open them
// from the deck itself: `filtersHref` is the deck's own copy of that page (discover/filters,
// circles/[id]/filters), so Back and Save come back to the deck.

// The header's filter icon, with a dot while any filter is set.
export function DiscoverFiltersButton({ filtersHref, iconColor }: { filtersHref: Href; iconColor?: string }) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const { session } = useSession();
  const filtered = useHasDiscoverFilters(session?.user.id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={filtered ? t("discover.filtersOn") : t("discover.filters")}
      hitSlop={8}
      onPress={() => router.push(filtersHref)}
    >
      <Ionicons
        name="options-outline"
        size={24}
        color={iconColor ?? (colorScheme === "dark" ? "#F3F3F5" : "#202126")}
      />
      {filtered ? (
        <View className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-accent-500 dark:border-ink-800" />
      ) : null}
    </Pressable>
  );
}

// Desktop web: the same as a chip at the end of the grid's chip row (DiscoverGrid),
// labelled, with the dot while any filter is set.
export function DiscoverFiltersChip({ filtersHref }: { filtersHref: Href }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const filtered = useHasDiscoverFilters(session?.user.id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={filtered ? t("discover.filtersOn") : t("discover.filters")}
      onPress={() => router.push(filtersHref)}
      className="h-10 flex-row items-center gap-2 rounded-full border border-primary-100 bg-white px-4 web:hover:bg-primary-100/40 dark:border-ink-700 dark:bg-ink-800"
    >
      <Ionicons name="options-outline" size={16} color="#0D7A52" />
      <Text className="text-sm text-ink-900 dark:text-ink-50">{t("discover.filters")}</Text>
      {filtered ? <View className="h-2 w-2 rounded-full bg-accent-500" /> : null}
    </Pressable>
  );
}

// An empty deck: with filters set, says so and offers to change them, since they're the
// likeliest reason; otherwise the deck's own "check back soon".
export function DiscoverEmpty({
  label,
  filtersHref,
  className,
}: {
  label: string;
  filtersHref: Href;
  className?: string;
}) {
  const { t } = useTranslation();
  const { session } = useSession();
  const filtered = useHasDiscoverFilters(session?.user.id);
  if (!filtered) return <EmptyState icon="sparkles" label={label} className={className} />;
  return (
    <EmptyState
      icon="sparkles"
      label={t("discover.emptyWithFilters")}
      className={className}
      action={
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(filtersHref)}
          className="-mt-2 flex-row items-center gap-1.5 rounded-full border border-primary-500 px-4 py-2 web:hover:bg-primary-100 dark:web:hover:bg-ink-800"
        >
          <Ionicons name="options-outline" size={16} className="text-primary-500" />
          <Text className="text-sm font-semibold text-primary-500">{t("discover.changeFilters")}</Text>
        </Pressable>
      }
    />
  );
}
