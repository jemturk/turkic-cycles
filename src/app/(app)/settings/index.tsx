import { Children, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Switch, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { supabase } from "@/api/client";
import { useSession } from "@/hooks/useSession";
import { useMyProfile } from "@/hooks/useProfile";
import { useMyVerificationStatus } from "@/hooks/useVerification";
import {
  useHasPlus,
  useIsTierTester,
  useMySubscription,
  usePlusWaitlist,
  useSetMyTestTier,
  useSetMyTestVerified,
} from "@/hooks/usePlus";
import {
  useDeleteAccount,
  useUpdateAppLocale,
  useUpdateDiscoverable,
  useUpdateNotificationPreferences,
  useUpdateProfileVisibility,
  useUpdateLocationVisibility,
  useUpdateTextSize,
  useUpdateThemePreference,
} from "@/hooks/useSettings";
import { useOnboardingStore } from "@/stores/onboarding";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Chip";
import { Avatar } from "@/components/Avatar";
import { Headline } from "@/components/design";
import { useWideLayout } from "@/hooks/useWideLayout";
import { showAlert } from "@/lib/alert";
import { CARD_SHADOW } from "@/theme/surfaces";
import { forgetSignedIn } from "@/lib/returningUser";
import { SettingsSkeleton } from "@/components/Skeleton";
import { FadeIn } from "@/components/FadeIn";
import { desktopColumnWidth } from "@/lib/desktopGrid";

type IconName = keyof typeof Ionicons.glyphMap;

// The small tinted tile every row leads with: pale coral-orange with a coral icon,
// the warm half of the logo's pair next to the teal of the selected chips and
// switches. The destructive rows (Delete account) get a solid coral tile instead.
// `solid` (Log out) is a filled teal tile, set apart like Delete's filled coral.
function RowIcon({ icon, danger = false, solid = false }: { icon: IconName; danger?: boolean; solid?: boolean }) {
  return (
    <View
      className={`h-9 w-9 items-center justify-center rounded-lg ${
        danger ? "bg-accent-500" : solid ? "bg-primary-500" : "bg-accent-100/60 dark:bg-ink-700"
      }`}
    >
      <Ionicons name={icon} size={20} color={danger || solid ? "#FFFFFF" : "#C1440E"} />
    </View>
  );
}

// Rows sit inside their section's white card (Section draws the dividers). Phone has
// no leading icon tile -- just the label, value and chevron -- as in the Figma.
const SECTION_ROW_CLASS = "flex-row items-center justify-between gap-3 px-4 py-3.5";
const WIDE_ROW_CLASS = "flex-row items-center justify-between gap-3 px-5 py-3.5";

// UI language endonyms, shown as each drill-in row's current value and in its sheet.
const LANGUAGE_NAMES: Record<string, string> = { en: "English", tr: "Türkçe", ru: "Русский", de: "Deutsch" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// One setting: icon, label (and an optional hint behind an (i) beside it), then either a value
// and a › for rows that open a page (onPress), or a control (`right`). `iconOnly`
// keeps just the icon on a phone, for rows whose controls need the width (the
// label still reaches screen readers).
function Row({
  icon,
  label,
  hint,
  value,
  onPress,
  right,
  danger = false,
  solid = false,
  iconOnly = false,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  danger?: boolean;
  solid?: boolean;
  iconOnly?: boolean;
}) {
  const { t } = useTranslation();
  const wide = useWideLayout();
  // Phone has no icon tile, so the label always shows there; desktop keeps iconOnly.
  const showLabel = !wide || !iconOnly;
  const className = `${wide ? WIDE_ROW_CLASS : SECTION_ROW_CLASS} ${onPress ? "web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700" : ""}`;
  const content = (
    <>
      <View
        className={`flex-row items-center gap-3 ${showLabel ? "flex-1" : ""}`}
        accessible={!showLabel}
        accessibilityLabel={showLabel ? undefined : label}
      >
        {wide ? <RowIcon icon={icon} danger={danger} solid={solid} /> : null}
        {showLabel ? (
          <View className="flex-1">
            <View className="flex-row flex-wrap items-center gap-1.5">
              <Text className={`text-base font-bold ${danger ? "text-accent-600" : "text-ink-900 dark:text-ink-50"}`}>{label}</Text>
              {/* The explanation behind an (i), so the row stays one line next to its control. */}
              {hint ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("common.moreInfo")}
                  accessibilityHint={hint}
                  hitSlop={10}
                  onPress={() => showAlert(label, hint)}
                >
                  <Ionicons name="information-circle-outline" size={18} color="#A0A1AA" />
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>
      {right}
      {onPress ? (
        <View className="flex-row items-center gap-1.5">
          {value ? <Text className="text-sm text-ink-400 dark:text-ink-300">{value}</Text> : null}
          <Ionicons name="chevron-forward" size={18} color="#A0A1AA" />
        </View>
      ) : null}
    </>
  );
  return onPress ? (
    <Pressable onPress={onPress} className={className}>
      {content}
    </Pressable>
  ) : (
    <View className={className}>{content}</View>
  );
}

// A group of rows: one white card with a hairline between rows (grouped settings,
// as on iOS and Android). Phone: the title just above the card; desktop web: inside.
function Section({ title, children }: { title?: string; children: ReactNode }) {
  const wide = useWideLayout();
  const rows = Children.toArray(children).map((child, index) => (
    <View key={index} className={index > 0 ? "border-t border-[#E8E6E0] dark:border-ink-700" : undefined}>
      {child}
    </View>
  ));
  if (!wide) {
    return (
      <View>
        {title ? (
          <Text className="mb-1.5 ml-1 mt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-300">
            {title}
          </Text>
        ) : null}
        {/* Grouped in one white card with a hairline between rows (Figma "Your
            space"); the shadow sits on an outer layer so the card clips its corners. */}
        <View className="rounded-[22px]" style={CARD_SHADOW}>
          <View className="overflow-hidden rounded-[22px] bg-white dark:bg-ink-800">{rows}</View>
        </View>
      </View>
    );
  }
  return (
    <View className="rounded-[22px]" style={CARD_SHADOW}>
      <View className="overflow-hidden rounded-[22px] bg-white dark:bg-ink-800">
        {title ? (
          <Text className="px-5 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-300">{title}</Text>
        ) : null}
        {rows}
      </View>
    </View>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: profile, isLoading: profileLoading } = useMyProfile(userId);
  // Until your profile is in: placeholder rows, not a "?" and "Add your name".
  const loading = !userId || profileLoading;
  const { data: verification } = useMyVerificationStatus(userId);
  const subscribed = useHasPlus(userId);
  const { data: onPlusWaitlist } = usePlusWaitlist(userId);
  // Testers only (tier_testers, 0056); set_my_test_tier refuses anyone else too.
  const { data: isTierTester } = useIsTierTester(userId);
  const { data: subscription } = useMySubscription(userId);
  const setTestTier = useSetMyTestTier(userId);
  const setTestVerified = useSetMyTestVerified(userId);
  const updateAppLocale = useUpdateAppLocale(userId);
  const updateThemePreference = useUpdateThemePreference(userId);
  const updateTextSize = useUpdateTextSize(userId);
  const updateNotifications = useUpdateNotificationPreferences(userId);
  const updateVisibility = useUpdateProfileVisibility(userId);
  const updateLocationVisibility = useUpdateLocationVisibility(userId);
  const updateDiscoverable = useUpdateDiscoverable(userId);
  const deleteAccount = useDeleteAccount();
  const resetOnboardingStore = useOnboardingStore((s) => s.reset);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const wide = useWideLayout();
  // Desktop: the screen's width beside the sidebar (measured), for lining the cards up.
  const [screenWidth, setScreenWidth] = useState(0);

  const location = [profile?.city, profile?.state].filter(Boolean).join(", ");
  const insets = useSafeAreaInsets();

  // The appearance rows (Language / Appearance / Text size) are drill-in rows: the
  // row shows the current value and opens a sheet of choices (see pickerConfig).
  const [picker, setPicker] = useState<"language" | "theme" | "textSize" | null>(null);
  const locale = profile?.app_locale ?? "en";
  const theme = profile?.theme_preference ?? "light";
  const textSize = profile?.text_size ?? "default";

  type Choice = { value: string; label: string; onSelect: () => void };
  const pickerConfig: Record<"language" | "theme" | "textSize", { title: string; current: string; options: Choice[] }> = {
    language: {
      title: t("settings.language"),
      current: locale,
      options: (["en", "tr", "ru", "de"] as const).map((v) => ({
        value: v,
        label: LANGUAGE_NAMES[v],
        onSelect: () => updateAppLocale.mutate(v),
      })),
    },
    theme: {
      title: t("settings.appearance"),
      current: theme,
      options: (["light", "dark"] as const).map((v) => ({
        value: v,
        label: t(`settings.${v}`),
        onSelect: () => updateThemePreference.mutate(v),
      })),
    },
    textSize: {
      title: t("settings.textSize"),
      current: textSize,
      options: (["small", "default", "large"] as const).map((v) => ({
        value: v,
        label: t(`settings.textSize${cap(v)}`),
        onSelect: () => updateTextSize.mutate(v),
      })),
    },
  };
  const activePicker = picker ? pickerConfig[picker] : null;

  // One sheet, reused for all three rows -- a bottom sheet on a phone, a centred
  // dialog on desktop web, matching EditableAvatar's picker.
  const choiceSheet = (
    <Modal transparent visible={!!activePicker} animationType="fade" onRequestClose={() => setPicker(null)}>
      <Pressable
        accessibilityLabel={t("common.close")}
        onPress={() => setPicker(null)}
        className={`flex-1 bg-black/50 px-3 ${wide ? "items-center justify-center" : "justify-end"}`}
        style={{ paddingBottom: wide ? 0 : insets.bottom + 12 }}
      >
        <Pressable onPress={() => {}} style={wide ? { width: 360 } : undefined}>
          <View className="overflow-hidden rounded-3xl bg-white dark:bg-ink-800">
            {activePicker ? (
              <Text className="px-5 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-300">
                {activePicker.title}
              </Text>
            ) : null}
            {activePicker?.options.map((opt, index) => {
              const selected = opt.value === activePicker.current;
              return (
                <Pressable
                  key={opt.value}
                  accessibilityRole="button"
                  aria-selected={selected}
                  onPress={() => {
                    opt.onSelect();
                    setPicker(null);
                  }}
                  className={`flex-row items-center justify-between gap-3 px-5 py-3.5 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700 ${
                    index > 0 ? "border-t border-[#E8E6E0] dark:border-ink-700" : ""
                  }`}
                >
                  <Text
                    className={`text-base ${selected ? "font-bold text-primary-600 dark:text-primary-400" : "text-ink-900 dark:text-ink-50"}`}
                  >
                    {opt.label}
                  </Text>
                  {selected ? <Ionicons name="checkmark" size={20} color="#0D7A52" /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );

  // local: after deleting the account the session is already invalid server-side,
  // so a global sign-out would fail -- just drop the session on this device.
  const signOut = async (scope: "global" | "local" = "global") => {
    resetOnboardingStore();
    await supabase.auth.signOut({ scope });
    router.replace("/");
  };

  const verified = verification?.status === "verified";

  // Phone: a compact row. Desktop web: your account at a glance -- picture, name,
  // place, Plus / Verified badges, and View profile / Edit.
  const profileSection = wide ? (
    <View className="flex-row items-center gap-4 rounded-[22px] bg-white p-5 dark:bg-ink-800" style={CARD_SHADOW}>
      <Avatar uri={profile?.avatar_url} name={profile?.display_name} size={64} />
      <View className="flex-1 gap-1.5">
        <Text className="font-display text-2xl text-ink-900 dark:text-ink-50" numberOfLines={1}>
          {profile?.display_name || t("profile.addYourName")}
        </Text>
        {location ? <Text className="text-sm text-ink-400 dark:text-ink-300">{location}</Text> : null}
        {subscribed || verified ? (
          <View className="flex-row gap-1.5">
            {subscribed ? (
              <View className="flex-row items-center gap-1 rounded-full bg-gold-100 px-2.5 py-1">
                <Ionicons name="star" size={12} color="#9C7A28" />
                <Text className="text-xs font-semibold text-gold-600">Plus</Text>
              </View>
            ) : null}
            {verified ? (
              <View className="flex-row items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1">
                <Ionicons name="checkmark-circle" size={12} color="#206E65" />
                <Text className="text-xs font-semibold text-teal-600">{t("settings.verification.verified")}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      <View className="gap-2">
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(app)/me/edit", { withAnchor: true })}
          className="h-10 flex-row items-center justify-center gap-1.5 rounded-full bg-primary-500 px-4 web:hover:bg-primary-600"
        >
          <Ionicons name="pencil" size={14} color="#FFFFFF" />
          <Text className="text-sm font-semibold text-white">{t("profile.editProfile")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(app)/me")}
          className="h-10 items-center justify-center rounded-full border border-primary-100 px-4 web:hover:bg-primary-100/40 dark:border-ink-700"
        >
          <Text className="text-sm font-semibold text-primary-600 dark:text-primary-400">{t("chat.viewProfile")}</Text>
        </Pressable>
      </View>
    </View>
  ) : (
    <Pressable
      className="flex-row items-center justify-between gap-3 rounded-[22px] bg-white px-4 py-3 dark:bg-ink-800 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
      style={CARD_SHADOW}
      onPress={() => router.push("/(app)/me")}
    >
      <View className="flex-1 flex-row items-center gap-3">
        <Avatar uri={profile?.avatar_url} name={profile?.display_name} size={48} />
        <View className="flex-1">
          <Text className="font-display text-lg text-ink-900 dark:text-ink-50" numberOfLines={1}>
            {profile?.display_name || t("profile.addYourName")}
          </Text>
          <Text className="text-sm text-ink-400 dark:text-ink-300" numberOfLines={1}>
            {location ? `${location} · ${t("settings.editProfileAccount")}` : t("settings.editProfileAccount")}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#A0A1AA" />
    </Pressable>
  );

  // The Figma "Your space" Plus banner: a dark card with a Citron arrow, carrying the
  // Plus status (so Plus isn't also a plain row below). Tapping opens the Plus page.
  const plusBanner = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("plus.title")}
      onPress={() => router.push("/(app)/plus")}
      className="flex-row items-center justify-between gap-3 rounded-[22px] bg-primary-600 px-5 py-4 dark:bg-ink-800 web:hover:opacity-95"
    >
      <View className="flex-1">
        <Text className="font-display text-lg text-white">{t("design.plusBanner")}</Text>
        <Text className="mt-0.5 text-sm text-primary-100">
          {subscribed
            ? `${t("plus.title")} · ${t("plus.statusActive")}`
            : onPlusWaitlist
              ? `${t("plus.title")} · ${t("plus.statusWaitlisted")}`
              : t("design.plusBannerSub")}
        </Text>
      </View>
      <View className="h-9 w-9 items-center justify-center rounded-full bg-citron-300">
        <Ionicons name="arrow-forward" size={18} color="#202126" />
      </View>
    </Pressable>
  );

  const appearanceSection = (
    <Section title={t("settings.preferencesAndSafety")}>
      <Row
        icon="language-outline"
        label={t("settings.language")}
        value={LANGUAGE_NAMES[locale]}
        onPress={() => setPicker("language")}
      />
      <Row
        icon="contrast-outline"
        label={t("settings.appearance")}
        value={t(`settings.${theme}`)}
        onPress={() => setPicker("theme")}
      />
      <Row
        icon="text-outline"
        label={t("settings.textSize")}
        value={t(`settings.textSize${cap(textSize)}`)}
        onPress={() => setPicker("textSize")}
      />
    </Section>
  );

  const accountSection = (
    <Section title={t("settings.account")}>
      <Row icon="person-outline" label={t("settings.account")} onPress={() => router.push("/(app)/settings/account", { withAnchor: true })} />
    </Section>
  );

  // Who you see (matching preferences) and whether others can find you there.
  const discoverSection = (
    <Section title={t("settings.yourConnections")}>
      <Row
        icon="options-outline"
        label={t("settings.matchingPreferences")}
        onPress={() => router.push("/(app)/settings/matching-preferences", { withAnchor: true })}
      />
      <Row
        icon="star-half-outline"
        label={t("settings.whatMatters")}
        onPress={() => router.push("/(app)/settings/what-matters", { withAnchor: true })}
      />
      <Row
        icon="sparkles-outline"
        label={t("settings.globalDiscover")}
        hint={t("settings.globalDiscoverHint")}
        right={
          <Switch
            value={profile?.discoverable ?? true}
            onValueChange={(discoverable) => updateDiscoverable.mutate(discoverable)}
          />
        }
      />
    </Section>
  );

  const safetySection = (
    <Section title={t("settings.safety")}>
      <Row
        icon="shield-checkmark-outline"
        label={t("settings.getVerified")}
        value={t(`settings.verification.${verification?.status ?? "unverified"}`)}
        onPress={() => router.push("/(app)/settings/verification", { withAnchor: true })}
      />
      <Row
        icon="shield-half-outline"
        label={t("settings.safetyCenter")}
        onPress={() => router.push("/(app)/settings/safety", { withAnchor: true })}
      />
    </Section>
  );

  const privacySection = (
    <Section title={t("settings.privacy")}>
      <Row
        icon="eye-outline"
        label={t("settings.profileVisibility")}
        right={
          <View className="flex-row gap-2">
            <Chip
              label={t("settings.visible")}
              selected={(profile?.profile_visibility ?? "visible") === "visible"}
              onPress={() => updateVisibility.mutate("visible")}
            />
            <Chip
              label={t("settings.hidden")}
              selected={profile?.profile_visibility === "hidden"}
              onPress={() => updateVisibility.mutate("hidden")}
            />
          </View>
        }
      />
      <Row
        icon="location-outline"
        label={t("settings.locationShown")}
        hint={t("settings.locationShownHint")}
        right={
          <View className="flex-row flex-wrap justify-end gap-2">
            {(["city", "state", "country"] as const).map((level) => (
              <Chip
                key={level}
                label={t(`settings.locationLevel.${level}`)}
                selected={(profile?.location_visibility ?? "city") === level}
                onPress={() => updateLocationVisibility.mutate(level)}
              />
            ))}
          </View>
        }
      />
      <Row
        icon="ban-outline"
        label={t("settings.blockedUsers")}
        onPress={() => router.push("/(app)/settings/blocked-users", { withAnchor: true })}
      />
      <Row
        icon="lock-closed-outline"
        label={t("settings.dataAndPrivacy")}
        onPress={() => router.push("/(app)/settings/static-page?topic=privacy", { withAnchor: true })}
      />
    </Section>
  );

  const notificationsSection = (
    <Section title={t("settings.notifications")}>
      <Row
        icon="notifications-outline"
        label={t("settings.pushNotifications")}
        right={
          <Switch
            value={profile?.push_notifications_enabled ?? true}
            onValueChange={(pushEnabled) => updateNotifications.mutate({ pushEnabled })}
          />
        }
      />
      <Row
        icon="mail-outline"
        label={t("settings.emailNotifications")}
        hint={t("settings.emailNotificationsHint")}
        right={
          <Switch
            value={profile?.email_notifications_enabled ?? false}
            onValueChange={(emailEnabled) => updateNotifications.mutate({ emailEnabled })}
          />
        }
      />
    </Section>
  );

  const communitySection = (
    <Section title={t("settings.community")}>
      <Row
        icon="book-outline"
        label={t("settings.communityGuidelines")}
        onPress={() => router.push("/(app)/settings/guidelines", { withAnchor: true })}
      />
      <Row
        icon="help-buoy-outline"
        label={t("settings.helpAndSupport")}
        onPress={() => router.push("/(app)/settings/help", { withAnchor: true })}
      />
      <Row
        icon="document-text-outline"
        label={t("settings.privacyPolicy")}
        onPress={() => router.push("/(app)/settings/legal?doc=privacy", { withAnchor: true })}
      />
      <Row
        icon="reader-outline"
        label={t("settings.termsOfService")}
        onPress={() => router.push("/(app)/settings/legal?doc=terms", { withAnchor: true })}
      />
    </Section>
  );

  // Log out and Delete account as rows (Delete in coral); confirming the delete
  // opens under them.
  // Temporary: named testers switch their own tier and Verified badge to try each state. English only,
  // like any test tool; removed again once purchases are tested for real.
  const testSection = isTierTester ? (
    <Section title="Test (testers only)">
      <Row
        icon="flask-outline"
        label="Subscription tier"
        right={
          <View className="flex-row flex-wrap justify-end gap-2">
            {/* Free and Plus only: Premium stays in the database but isn't offered. */}
            {(["free", "plus"] as const).map((tier) => (
              <Chip
                key={tier}
                label={tier === "free" ? "Free" : "Plus"}
                selected={subscription?.tier === tier}
                onPress={() =>
                  setTestTier.mutate(tier, { onError: (e) => showAlert("Couldn't switch", e.message) })
                }
              />
            ))}
          </View>
        }
      />
      <Row
        icon="shield-checkmark-outline"
        label="Verified"
        right={
          <Switch
            value={verification?.status === "verified"}
            disabled={setTestVerified.isPending}
            onValueChange={(verified) =>
              setTestVerified.mutate(verified, { onError: (e) => showAlert("Couldn't switch", e.message) })
            }
          />
        }
      />
    </Section>
  ) : null;

  const dangerSection = (
    <>
      <Section>
        <Row icon="log-out-outline" label={t("settings.logOut")} solid onPress={() => signOut()} />
        <Row
          icon="trash-outline"
          label={t("settings.deleteAccount")}
          danger
          onPress={() => setConfirmingDelete(true)}
        />
      </Section>

      {confirmingDelete ? (
        <View className="gap-2 rounded-xl border border-accent-500 bg-white dark:bg-ink-800 p-4">
          <Text className="text-sm text-ink-700 dark:text-ink-200">{t("settings.deleteAccountWarning")}</Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Button label={t("settings.cancel")} variant="secondary" onPress={() => setConfirmingDelete(false)} />
            </View>
            <View className="flex-1">
              <Button
                label={deleteAccount.isPending ? t("common.loading") : t("settings.confirmDelete")}
                disabled={deleteAccount.isPending}
                onPress={() =>
                  deleteAccount.mutate(undefined, {
                    // A deleted account is a fresh start: the intro again, not Log in.
                    onSuccess: () => forgetSignedIn().then(() => signOut("local")),
                    onError: () => showAlert(t("settings.deleteAccountFailed")),
                  })
                }
              />
            </View>
          </View>
        </View>
      ) : null}
    </>
  );

  // Desktop web: a large title and the sections as cards in two columns, in place
  // of AppHeader and the phone's single list.
  if (wide) {
    return (
      <>
      <ScrollView
        className="flex-1 bg-primary-50 dark:bg-ink-950"
        contentContainerClassName="px-20 pb-12 pt-9"
        showsVerticalScrollIndicator={false}
        onLayout={(e) => setScreenWidth(e.nativeEvent.layout.width)}
      >
        {/* Exactly as wide as the Connections / Discover grid's full row, so the
            cards' right edge lines up with theirs (lib/desktopGrid.ts). */}
        <View className="gap-6" style={screenWidth > 0 ? { width: desktopColumnWidth(screenWidth) } : undefined}>
          <Text className="font-display text-4xl text-ink-900 dark:text-ink-50">{t("tabs.settings")}</Text>
          {loading ? (
            <SettingsSkeleton columns={2} />
          ) : (
            <FadeIn style={{ flexDirection: "row", alignItems: "flex-start", gap: 24 }}>
              <View className="flex-1 gap-4">
                {testSection}
                {profileSection}
                {plusBanner}
                {appearanceSection}
                {accountSection}
                {discoverSection}
                {safetySection}
              </View>
              <View className="flex-1 gap-4">
                {privacySection}
                {notificationsSection}
                {communitySection}
                {dangerSection}
              </View>
            </FadeIn>
          )}
        </View>
      </ScrollView>
      {choiceSheet}
      </>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <ScrollView className="flex-1 px-6 pt-2" contentContainerClassName="pb-10">
        {loading ? (
          <SettingsSkeleton />
        ) : (
          // Figma "Your space" order: profile row, then the headline, the Plus
          // banner, Your connections, Preferences & safety, then the rest.
          <FadeIn style={{ gap: 10 }}>
            {profileSection}
            <View className="gap-1 pb-1 pt-4">
              <Headline>{t("design.settingsHeadline")}</Headline>
              <Text className="text-base text-ink-400 dark:text-ink-300">{t("design.settingsSub")}</Text>
            </View>
            {plusBanner}
            {discoverSection}
            {appearanceSection}
            {accountSection}
            {safetySection}
            {privacySection}
            {notificationsSection}
            {communitySection}
            {testSection}
            {dangerSection}
          </FadeIn>
        )}
      </ScrollView>
      {choiceSheet}
    </SafeAreaView>
  );
}
