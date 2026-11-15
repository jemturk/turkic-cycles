import { View } from "react-native";
import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";

import { AppMark } from "@/components/AppMark";
import { Text } from "@/components/Text";
import { LEGAL_CONTACT } from "@/constants/legal";

// The website's footer on a desktop-width window: a dark teal band (the logo's
// darkest colour) under the signed-out screens and public documents (AppFrame,
// LegalPage) and under the signed-in app ((app)/_layout.tsx). Not on phones, where
// Settings has these links.
//
// Signed out, it links the public pages the stores and emails point to; signed in,
// the same documents inside the app (with the sidebar), plus Help.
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

// Cream on the dark teal is about 8:1 at full strength, so even the dimmer copyright
// line (75%) stays well above 4.5:1.
const LINK_CLASS = "text-sm text-[#FBF7EE]/90 web:hover:text-white web:hover:underline";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const { t } = useTranslation();
  const links = signedIn ? APP_LINKS : PUBLIC_LINKS;
  return (
    <View
      role="contentinfo"
      className="w-full flex-row flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-[#14524F] px-10 py-4"
    >
      <View className="flex-row items-center gap-2.5">
        <AppMark size={24} onDark />
        <Text className="text-sm text-[#FBF7EE]/75">{t("footer.copyright", { year: new Date().getFullYear() })}</Text>
      </View>
      <View className="flex-row flex-wrap items-center gap-x-6 gap-y-2">
        {links.map(({ key, href }) => (
          <Link key={key} href={href} className={LINK_CLASS}>
            {t(key)}
          </Link>
        ))}
        <Link href={`mailto:${LEGAL_CONTACT}`} className={LINK_CLASS}>
          {t("footer.contact")}
        </Link>
      </View>
    </View>
  );
}
