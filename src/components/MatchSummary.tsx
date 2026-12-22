import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import type { MatchInfo } from "@/api/discover";

// On a Discover card: "Great fit" when the matching model says so, and the top
// reasons ("3 shared interests · Nearby"). Never a country or an exact distance --
// heritage is just "Shared heritage", distance just "Nearby".
// manrope-blue: Citron chips over the photo ("You both speak Turkish" in the Figma).
export function MatchSummary({ match, className = "" }: { match: MatchInfo | undefined; className?: string }) {
  const { t } = useTranslation();
  if (!match || match.score === null) return null;
  const reasons = match.reasons
    .slice(0, 2)
    .map((reason) => t(`discover.reasons.${reason.criterion}`, { count: reason.count ?? 0 }));
  if (!match.strong && reasons.length === 0) return null;

  return (
    <View className={`flex-row flex-wrap items-center gap-1.5 ${className}`}>
      {match.strong ? (
        <View className="flex-row items-center gap-1 rounded-full bg-citron-300 px-3 py-1">
          <Ionicons name="sparkles" size={12} color="#202126" />
          <Text className="text-xs font-bold text-ink-900">{t("discover.strongMatch")}</Text>
        </View>
      ) : null}
      {reasons.map((reason) => (
        <View key={reason} className="rounded-full bg-citron-300 px-3 py-1">
          <Text className="text-xs font-bold text-ink-900">{reason}</Text>
        </View>
      ))}
    </View>
  );
}
