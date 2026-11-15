import { Linking, Pressable, View } from "react-native";
import { Link, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { AppMark } from "@/components/AppMark";
import { Text } from "@/components/Text";
import { LEGAL_CONTACT } from "@/constants/legal";
import { SOCIAL_LINKS } from "@/constants/social";

// The website's footer on a desktop-width window: a muted, greyed dark teal band
// (quieter than the logo's #14524F) under the signed-out screens and public documents
// (AppFrame, LegalPage) and under the signed-in app ((app)/_layout.tsx). Not on
// phones, where Settings has these links.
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

// Cream on the band is about 8:1 at full strength (7:1 for the 90% links), and the
// dimmer copyright line (75%) still about 5.4:1.
const LINK_CLASS = "text-sm text-[#FBF7EE]/90 web:hover:text-white web:hover:underline";
// The social icons: greyed, brightening on hover. Accounts without a url yet are dimmer.
const SOCIAL_COLOR = "rgba(251,247,238,0.55)";
const SOCIAL_PENDING_COLOR = "rgba(251,247,238,0.3)";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const { t } = useTranslation();
  const links = signedIn ? APP_LINKS : PUBLIC_LINKS;
  return (
    <View role="contentinfo" className="w-full flex-row flex-wrap items-center gap-x-8 gap-y-3 bg-[#33504D] px-10 py-4">
      <View className="min-w-[200px] flex-1 flex-row items-center gap-2.5">
        <AppMark size={24} onDark />
        <Text className="text-sm text-[#FBF7EE]/75">{t("footer.copyright", { year: new Date().getFullYear() })}</Text>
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
                color={!url ? SOCIAL_PENDING_COLOR : hovered ? "#FBF7EE" : SOCIAL_COLOR}
              />
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
