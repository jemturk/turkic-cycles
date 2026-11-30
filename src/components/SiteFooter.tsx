import { Linking, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";

import { AppMark } from "@/components/AppMark";
import { Text } from "@/components/Text";
import { LEGAL_CONTACT } from "@/constants/legal";
import { SOCIAL_LINKS } from "@/constants/social";

// The website's footer on a desktop-width window: a white band like the sidebar and
// cards, with a soft shadow above (the dark card colour in dark mode), under the
// signed-out screens and public documents (AppFrame, LegalPage) and under the
// signed-in app ((app)/_layout.tsx). Not on phones, where Settings has these links.
//
// Three parts: who runs the site on the left, the links in the middle, Halka's social
// accounts (greyed icons) on the right. Signed out, the links are the public pages the
// stores and emails point to; signed in, the same documents inside the app, plus Help.
const PUBLIC_LINKS: { key: string; href: Href }[] = [
  { key: "footer.privacy", href: "/privacy" },
  { key: "footer.terms", href: "/terms" },
  { key: "footer.childSafety", href: "/child-safety" },
  { key: "footer.deleteAccount", href: "/delete-account" },
];
const APP_LINKS: { key: string; href: Href }[] = [
  { key: "footer.privacy", href: "/(app)/settings/legal?doc=privacy" },
  { key: "footer.terms", href: "/(app)/settings/legal?doc=terms" },
  { key: "footer.help", href: "/(app)/settings/help" },
];

// On white: links (ink-700) about 10:1, the copyright line (ink-400) about 5.9:1.
const LINK_CLASS = "text-sm text-ink-700 web:hover:text-primary-600 web:hover:underline dark:text-ink-200";
// The social icons: grey, teal on hover; accounts without a url yet are paler still
// (and not links).
const SOCIAL = {
  light: { color: "#6B6C75", hover: "#463BEF", pending: "#C8C9D0" },
  dark: { color: "#A0A1AA", hover: "#F3F3F5", pending: "#6B6C75" },
};
// Below this the footer stacks (see SiteFooter).
const NARROW_WIDTH = 700;
// A soft shadow cast up onto the page, as the cards cast theirs.
const BAND_SHADOW = {
  shadowColor: "#4A2814",
  shadowOffset: { width: 0, height: -6 },
  shadowOpacity: 0.06,
  shadowRadius: 18,
  zIndex: 1,
};

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const { t } = useTranslation();
  const links = signedIn ? APP_LINKS : PUBLIC_LINKS;
  const { colorScheme } = useColorScheme();
  const social = SOCIAL[colorScheme === "dark" ? "dark" : "light"];
  // A phone-width window (the homepage is shown at any width): the three parts stack,
  // centred, with a hairline on top instead of the shadow (which showed as a muddy band
  // there) and room for the phone's home bar underneath.
  const { width } = useWindowDimensions();
  const narrow = width < NARROW_WIDTH;
  const insets = useSafeAreaInsets();
  return (
    <View
      role="contentinfo"
      className={`w-full bg-white dark:bg-ink-800 ${
        narrow
          ? "items-center gap-5 border-t border-ink-100 px-6 pt-7 dark:border-ink-700"
          : "flex-row flex-wrap items-center gap-x-8 gap-y-3 px-10 py-4"
      }`}
      style={narrow ? { paddingBottom: 24 + insets.bottom } : BAND_SHADOW}
    >
      <View className={`flex-row items-center gap-2.5 ${narrow ? "" : "min-w-[200px] flex-1"}`}>
        <AppMark size={24} />
        <Text className="text-sm text-ink-400 dark:text-ink-300">{t("footer.copyright", { year: new Date().getFullYear() })}</Text>
      </View>

      <View className={`flex-row flex-wrap items-center justify-center gap-x-6 gap-y-3 ${narrow ? "w-full" : ""}`}>
        {links.map(({ key, href }) => (
          <Link key={key} href={href} className={LINK_CLASS}>
            {t(key)}
          </Link>
        ))}
        <Link href={`mailto:${LEGAL_CONTACT}`} className={LINK_CLASS}>
          {t("footer.contact")}
        </Link>
      </View>

      <View className={`flex-row items-center gap-5 ${narrow ? "justify-center" : "min-w-[200px] flex-1 justify-end"}`}>
        {SOCIAL_LINKS.map(({ name, icon, url }) => (
          <Pressable
            key={name}
            accessibilityRole="link"
            accessibilityLabel={name}
            disabled={!url}
            onPress={() => url && Linking.openURL(url)}
          >
            {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
              <Ionicons
                name={icon}
                size={20}
                color={!url ? social.pending : hovered ? social.hover : social.color}
              />
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
