import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";

type SwipeAction = "pass" | "save" | "like";

// Same look on the Discover deck and on a profile opened from it. manrope-blue (the
// Figma's People and Profile frames): Pass and Save are Lilac squares with a Cobalt
// icon, and Like is the wide Cobalt "Say hello" button beside them -- the parent lets
// it fill the rest of the row (flex: 1).
const ICONS: Record<"pass" | "save", keyof typeof Ionicons.glyphMap> = { pass: "close", save: "bookmark-outline" };

const LABEL_KEYS: Record<SwipeAction, "discover.pass" | "discover.save" | "discover.like"> = {
  pass: "discover.pass",
  save: "discover.save",
  like: "discover.like",
};

export function SwipeButton({ action, onPress }: { action: SwipeAction; onPress: () => void }) {
  const { t } = useTranslation();
  if (action === "like") {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(LABEL_KEYS.like)}
        className="h-14 flex-1 items-center justify-center rounded-2xl bg-primary-500 web:hover:bg-primary-600"
        onPress={onPress}
      >
        <Text className="text-base font-bold text-white">{t("design.sayHello")}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(LABEL_KEYS[action])}
      className="h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 dark:bg-ink-800"
      onPress={onPress}
    >
      <Ionicons name={ICONS[action]} size={action === "pass" ? 26 : 22} color="#463BEF" />
    </Pressable>
  );
}
