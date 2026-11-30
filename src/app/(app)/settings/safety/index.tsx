import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { SubPage, Group, Item, Note } from "@/components/SettingsUI";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";

import { Text } from "@/components/Text";
import { useSession } from "@/hooks/useSession";
import { useMyProfile } from "@/hooks/useProfile";
import { useCancelSafetyPlan, useCheckInSafetyPlan, useMySafetyPlans } from "@/hooks/useSafety";
import { alertMessage, cancelCheckInReminders, checkInTime, planContacts, textContacts } from "@/lib/safetyAlerts";
import type { Tables } from "@/types/database";
import { showAlert } from "@/lib/alert";

type SafetyItem = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
};

// The member's upcoming and overdue safety plans. manrope-blue (the Figma's Safety
// frame): each a dark card -- "YOUR PLAN", who you're meeting large, when and where,
// the check-in time in Citron and a wide Citron "I'm okay, check in" -- with Alert my
// contacts (a Lilac pill; coral when overdue) and Cancel plan under it. Hidden when
// there are none. Overdue: the check-in time has passed without a check-in -- the
// server marks it (0009's cron), and the card also shows it as soon as the time passes.
function YourPlans() {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: plans } = useMySafetyPlans(userId);
  const { data: profile } = useMyProfile(userId);
  const checkIn = useCheckInSafetyPlan(userId);
  const cancel = useCancelSafetyPlan(userId);
  // Ticks every minute, so a card turns overdue on its own while the screen is open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const open = (plans ?? []).filter((plan) => plan.status === "active" || plan.status === "overdue");
  if (open.length === 0) return null;

  async function alertContacts(plan: Tables<"safety_plans">) {
    const result = await textContacts(planContacts(plan), alertMessage(t, plan, profile?.display_name || ""));
    if (result === "unavailable" || result === "no-phones") {
      showAlert(t("safetyAlerts.cantTextTitle"), t("safetyAlerts.cantTextBody"));
    }
  }

  return (
    <View className="gap-4">
      {open.map((plan) => {
        const due = checkInTime(plan);
        const overdue = plan.status === "overdue" || due.getTime() < now;
        return (
          <View key={plan.id} className="gap-3">
            <View className="gap-3 rounded-[24px] bg-ink-900 p-5 dark:bg-ink-800">
              <View className={`self-start rounded-full px-3 py-1 ${overdue ? "bg-accent-500" : "bg-citron-300"}`}>
                <Text className={`text-[10px] font-bold uppercase tracking-wider ${overdue ? "text-white" : "text-ink-900"}`}>
                  {t("design.yourPlan")}
                </Text>
              </View>
              <Text className="font-display text-[26px] leading-[30px] text-white">
                {t("safetyAlerts.meeting", { name: plan.meeting_with })}
              </Text>
              <View className="gap-1">
                <Text className="text-sm text-white/85">{format(new Date(plan.meeting_at), "EEE, MMM d · h:mm a")}</Text>
                {plan.location ? <Text className="text-sm text-white/85">{plan.location}</Text> : null}
              </View>
              <View className="flex-row items-center gap-1.5">
                <Ionicons name={overdue ? "alert-circle-outline" : "time-outline"} size={16} color={overdue ? "#FF8A65" : "#DCFA76"} />
                <Text className={`text-sm font-bold ${overdue ? "text-accent-400" : "text-citron-300"}`}>
                  {overdue
                    ? t("safetyAlerts.overdueSince", { time: format(due, "h:mm a") })
                    : t("safetyAlerts.checkInBy", { time: format(due, "h:mm a") })}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  checkIn.mutate(plan.id);
                  cancelCheckInReminders(plan.id);
                }}
                className="mt-1 h-14 items-center justify-center rounded-2xl bg-citron-300 web:hover:bg-citron-100"
              >
                <Text className="text-base font-bold text-ink-900">{t("safetyAlerts.checkIn")}</Text>
              </Pressable>
            </View>
            <View className="flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => alertContacts(plan)}
                className={`h-12 flex-1 items-center justify-center rounded-full ${overdue ? "bg-accent-500" : "bg-primary-100 dark:bg-ink-800"}`}
              >
                <Text className={`text-sm font-bold ${overdue ? "text-white" : "text-primary-500 dark:text-primary-400"}`}>
                  {t("safetyAlerts.alertContacts")}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  cancel.mutate(plan.id);
                  cancelCheckInReminders(plan.id);
                }}
                className="h-12 flex-1 items-center justify-center rounded-full"
              >
                <Text className="text-sm font-bold text-ink-700 dark:text-ink-200">{t("safetyAlerts.cancelPlan")}</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function SafetyCenter() {
  const { t } = useTranslation();
  const items: SafetyItem[] = [
    {
      icon: "shield-checkmark-outline",
      title: t("settings.safetyCenterScreen.verificationTitle"),
      subtitle: t("settings.safetyCenterScreen.verificationSubtitle"),
      onPress: () => router.push("/(app)/settings/verification", { withAnchor: true }),
    },
    {
      icon: "location-outline",
      title: t("settings.safetyCenterScreen.sharePlansTitle"),
      subtitle: t("settings.safetyCenterScreen.sharePlansSubtitle"),
      onPress: () => router.push("/(app)/settings/safety/share-plans", { withAnchor: true }),
    },
    {
      icon: "flag-outline",
      title: t("settings.safetyCenterScreen.reportBlockTitle"),
      subtitle: t("settings.safetyCenterScreen.reportBlockSubtitle"),
      onPress: () => router.push("/(app)/report"),
    },
    {
      icon: "information-circle-outline",
      title: t("settings.safetyCenterScreen.meetingTipsTitle"),
      subtitle: t("settings.safetyCenterScreen.meetingTipsSubtitle"),
      onPress: () => router.push("/(app)/settings/guidelines", { withAnchor: true }),
    },
    {
      icon: "document-text-outline",
      title: t("settings.safetyCenterScreen.communityGuidelinesTitle"),
      subtitle: "",
      onPress: () => router.push("/(app)/settings/guidelines", { withAnchor: true }),
    },
    {
      icon: "headset-outline",
      title: t("settings.safetyCenterScreen.contactSupportTitle"),
      subtitle: "",
      onPress: () => router.push("/(app)/settings/help", { withAnchor: true }),
    },
  ];

  return (
    <SubPage
      title={t("settings.safetyCenterScreen.heading")}
      headline={t("design.safetyHeadline")}
      subtitle={t("design.safetySub")}
    >
      <YourPlans />
      <Text accessibilityRole="header" className="mt-2 font-display text-[22px] leading-[28px] text-ink-900 dark:text-ink-50">
        {t("design.toolkit")}
      </Text>
      <Group>
        {items.map((item) => (
          <Item key={item.title} icon={item.icon} title={item.title} subtitle={item.subtitle} onPress={item.onPress} />
        ))}
      </Group>
      <Note icon="warning-outline" tone="warning">
        {t("settings.safetyCenterScreen.emergencyDisclaimer")}
      </Note>
    </SubPage>
  );
}
