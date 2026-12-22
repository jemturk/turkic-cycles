import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { useStackScreenOptions } from "@/hooks/useStackScreenOptions";

// A page reached directly (a deep link) still has the Events home under it, so its
// back button goes up to it rather than to whichever tab came before.
export const unstable_settings = { anchor: "index" };

export default function EventsLayout() {
  const { t } = useTranslation();
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      <Stack.Screen name="index" options={{ headerShown: true, title: t("tabs.events") }} />
    </Stack>
  );
}
