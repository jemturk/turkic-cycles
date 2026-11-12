import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";

// Shown instead of the create-circle / create-event form to someone who can't host
// yet (migration 0074): a verified ID first; then, for a new circle, room under their
// membership's circle count (Free runs 1, Plus up to 5), with Plus to get more.
export function HostRequirements({
  verified,
  allowance,
}: {
  verified: boolean;
  // The create-circle page only: circles owned and the most allowed.
  allowance?: { owned: number; maxCircles: number };
}) {
  const { t } = useTranslation();

  if (!verified) {
    return (
      <View className="gap-3">
        <Text className="text-base text-ink-700 dark:text-ink-200">{t("circles.hostRequirements")}</Text>
        <RequirementRow
          label={t("circles.requireVerified")}
          met={false}
          onPress={() => router.push("/(app)/settings/verification", { withAnchor: true })}
        />
      </View>
    );
  }
  if (!allowance) return null;

  // Verified, at the most circles their membership allows.
  const onFree = allowance.maxCircles < 5;
  return (
    <View className="gap-3">
      <Text className="text-base text-ink-700 dark:text-ink-200">
        {onFree ? t("circles.circleLimitFree") : t("circles.circleLimitPlus", { count: allowance.maxCircles })}
      </Text>
      {onFree ? <RequirementRow label={t("circles.getPlus")} met={false} onPress={() => router.push("/(app)/plus")} /> : null}
    </View>
  );
}

function RequirementRow({ label, met, onPress }: { label: string; met: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={met}
      className="flex-row items-center gap-3 rounded-xl border border-primary-100 dark:border-ink-700 bg-white dark:bg-ink-800 px-4 py-3"
    >
      <Ionicons name={met ? "checkmark-circle" : "ellipse-outline"} size={22} color={met ? "#2C8B80" : "#9CA3AF"} />
      <Text className="flex-1 text-base text-ink-900 dark:text-ink-50">{label}</Text>
      {met ? null : <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />}
    </Pressable>
  );
}
