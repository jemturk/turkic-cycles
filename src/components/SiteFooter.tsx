import { Linking, Pressable, View } from "react-native";
import { Link, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "nativewind";

import { AppMark } from "@/components/AppMark";
import { Text } from "@/components/Text";
import { LEGAL_CONTACT } from "@/constants/legal";
import { SOCIAL_LINKS } from "@/constants/social";

// The website's footer on a desktop-width window: a pale teal band (the selected
// sidebar item's tint; the dark card colour in dark mode) under the signed-out
// screens and public documents (AppFrame, LegalPage) and under the signed-in app
// ((app)/_layout.tsx). Not on phones, where Settings has these links.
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

// On the pale teal: links 5.8:1, the copyright line 4.9:1.
const LINK_CLASS = "text-sm text-primary-600 web:hover:underline dark:text-ink-200";
// The social icons: greyed teal, darkening on hover; accounts without a url yet are
// paler still (and not links).
const SOCIAL = {
  light: { color: "#4E6B68", hover: "#0E6470", pending: "#7FA7A2" },
  dark: { color: "#A99C95", hover: "#F5F1EE", pending: "#6E625C" },
};

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const { t } = useTranslation();
  const links = signedIn ? APP_LINKS : PUBLIC_LINKS;
  const { colorScheme } = useColorScheme();
  const social = SOCIAL[colorScheme === "dark" ? "dark" : "light"];
  return (
    <View role="contentinfo" className="w-full flex-row flex-wrap items-center gap-x-8 gap-y-3 bg-[#E3EFEE] px-10 py-4 dark:bg-ink-800">
      <View className="min-w-[200px] flex-1 flex-row items-center gap-2.5">
        <AppMark size={24} />
        <Text className="text-sm text-[#4E6B68] dark:text-ink-300">{t("footer.copyright", { year: new Date().getFullYear() })}</Text>
      </View>

      <View className="flex-row flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {links.map(({ key, href }) => (
          <Link key={key} href={href} className={LINK_CLASS}>
            {t(key)}
          </Link>
        ))}
        <Link href={`mailto:${LEGAL_CONTACT}`} className={LINK_CLASS}>
          {t("footer.contact")}
        </Link>
      </View>

      <View className="min-w-[200px] flex-1 flex-row items-center justify-end gap-4">
        {SOCIAL_LINKS.map(({ name, icon, url }) => (
          <Pressable
            key={name}
            accessibilityRole="link"
            accessibilityLabel={name}
            disabled={!url}
            onPress={() => url && Linking.openURL(url)}
          >
            {({ hovered }: { hovered?: boolean }) => (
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
