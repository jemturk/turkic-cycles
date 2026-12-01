import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { useStackScreenOptions } from "@/hooks/useStackScreenOptions";

// A page reached directly (a link from another tab, a notification, a deep link) still
// has the Connections page under it, so its back button goes up to it rather than to
// whichever tab came before.
export const unstable_settings = { anchor: "index" };

export default function ConnectionsLayout() {
  const { t } = useTranslation();
  return (
    <Stack screenOptions={useStackScreenOptions()}>
      {/* Connections is no longer a tab; it's pushed from Inbox / Discover, so the
          screen draws its own in-body back header (phone) or title (desktop). */}
      <Stack.Screen name="index" options={{ headerShown: false, title: t("tabs.connections") }} />
    </Stack>
  );
}
