import { router } from "expo-router";
import { useTranslation } from "react-i18next";

import { Group, Item, SubPage } from "@/components/SettingsUI";

// Legal, from Settings: the Privacy Policy and the Terms of Service.
export default function LegalDocuments() {
  const { t } = useTranslation();
  return (
    <SubPage title={t("settings.legal")}>
      <Group>
        <Item
          icon="document-text-outline"
          title={t("settings.privacyPolicy")}
          onPress={() => router.push("/(app)/settings/legal?doc=privacy", { withAnchor: true })}
        />
        <Item
          icon="reader-outline"
          title={t("settings.termsOfService")}
          onPress={() => router.push("/(app)/settings/legal?doc=terms", { withAnchor: true })}
        />
      </Group>
    </SubPage>
  );
}
