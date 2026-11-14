import { Image, Linking, Platform, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";

import { APP_STORE_LIVE, APP_STORE_URL, PLAY_STORE_LIVE, PLAY_STORE_URL } from "@/constants/stores";

// The official "Download on the App Store" and "Get it on Google Play" badges, on the
// website only (the apps are already installed). A phone sees its own store's badge;
// a computer sees both. The images are served from public/badges: Apple's in English
// (its localized badges aren't downloadable here), Google's in the member's language.
const PLAY_LANGUAGES = ["en", "de", "tr", "ru"];

function deviceStores(): { ios: boolean; android: boolean } {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && typeof document !== "undefined" && "ontouchend" in document);
  const android = /Android/i.test(ua);
  return ios || android ? { ios, android } : { ios: true, android: true };
}

export function StoreBadges() {
  const { i18n } = useTranslation();
  if (Platform.OS !== "web") return null;

  const device = deviceStores();
  const showApple = APP_STORE_LIVE && device.ios;
  const showPlay = PLAY_STORE_LIVE && device.android;
  if (!showApple && !showPlay) return null;

  const lang = (i18n.language ?? "en").slice(0, 2);
  const playLang = PLAY_LANGUAGES.includes(lang) ? lang : "en";

  return (
    <View className="flex-row flex-wrap items-center justify-center gap-1">
      {showApple ? (
        <Pressable accessibilityRole="link" accessibilityLabel="Download on the App Store" onPress={() => Linking.openURL(APP_STORE_URL)}>
          {/* Apple's badge is 119.66 x 40 with no margin; Google's PNG includes its own
              padding, so it's drawn taller to look the same size. */}
          <Image source={{ uri: "/badges/app-store.svg" }} style={{ width: 132, height: 44 }} resizeMode="contain" />
        </Pressable>
      ) : null}
      {showPlay ? (
        <Pressable accessibilityRole="link" accessibilityLabel="Get it on Google Play" onPress={() => Linking.openURL(PLAY_STORE_URL)}>
          <Image source={{ uri: `/badges/google-play-${playLang}.png` }} style={{ width: 165, height: 64 }} resizeMode="contain" />
        </Pressable>
      ) : null}
    </View>
  );
}
