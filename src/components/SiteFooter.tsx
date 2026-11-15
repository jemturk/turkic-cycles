import { View } from "react-native";
import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";

import { AppMark } from "@/components/AppMark";
import { Text } from "@/components/Text";
import { LEGAL_CONTACT } from "@/constants/legal";

// The website's footer on a desktop-width window, under the signed-out screens and
// the public documents (AppFrame, LegalPage): who runs the site, the public pages
// the stores and emails link to, and how to reach us. Not in the signed-in app --
// its sidebar carries the legal links instead (DesktopSidebar) -- nor on phones,
// where Settings has them.
const LINKS: { key: string; href: Href }[] = [
  { key: "footer.privacy", href: "/privacy" },
  { key: "footer.terms", href: "/terms" },
  { key: "footer.childSafety", href: "/child-safety" },
  { key: "footer.deleteAccount", href: "/delete-account" },
];

const LINK_CLASS = "text-sm text-ink-700 web:hover:text-primary-600 web:hover:underline dark:text-ink-200";

export function SiteFooter() {
  const { t } = useTranslation();
  return (
    <View
      role="contentinfo"
      className="w-full flex-row flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-primary-100 px-10 py-5 dark:border-ink-800"
    >
      <View className="flex-row items-center gap-2.5">
        <AppMark size={24} />
        <Text className="text-sm text-ink-400 dark:text-ink-300">
          {t("footer.copyright", { year: new Date().getFullYear() })}
        </Text>
      </View>
      <View className="flex-row flex-wrap items-center gap-x-6 gap-y-2">
        {LINKS.map(({ key, href }) => (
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
