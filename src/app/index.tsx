import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { Redirect } from "expo-router";

import { HomePage } from "@/components/HomePage";
import { useSession } from "@/hooks/useSession";
import { useMyProfile } from "@/hooks/useProfile";
import { hasSignedInBefore, markSignedIn } from "@/lib/returningUser";

type OnboardingRoute =
  | "/(onboarding)/step-1"
  | "/(onboarding)/step-2"
  | "/(onboarding)/step-3"
  | "/(onboarding)/step-4"
  | "/(onboarding)/step-5";

const ONBOARDING_STEP_ROUTES: Record<number, OnboardingRoute> = {
  1: "/(onboarding)/step-1",
  2: "/(onboarding)/step-2",
  3: "/(onboarding)/step-3",
  4: "/(onboarding)/step-4",
  5: "/(onboarding)/step-5",
};

export default function Index() {
  const { session, isLoading: sessionLoading } = useSession();
  const { data: profile, isLoading: profileLoading } = useMyProfile(session?.user.id);
  // Signed out: someone who has signed in here before goes to Log in, not the intro.
  const [returning, setReturning] = useState<boolean | null>(null);
  const userId = session?.user.id;
  useEffect(() => {
    if (sessionLoading) return;
    if (userId) markSignedIn();
    else hasSignedInBefore().then(setReturning);
  }, [sessionLoading, userId]);

  if (sessionLoading || (session && profileLoading) || (!session && returning === null)) {
    return (
      <View className="flex-1 items-center justify-center bg-primary-50 dark:bg-ink-950">
        <ActivityIndicator color="#127A87" />
      </View>
    );
  }

  // The website's front door is its homepage, with Log in and Join on it; the apps
  // open straight into the intro (or Log in, for someone who has signed in before).
  if (!session) {
    if (Platform.OS === "web") return <HomePage />;
    return <Redirect href={returning ? "/(auth)/login" : "/(auth)/welcome"} />;
  }

  if (!profile?.onboarding_completed_at) {
    const step = profile?.onboarding_step ?? 1;
    return <Redirect href={ONBOARDING_STEP_ROUTES[step] ?? ONBOARDING_STEP_ROUTES[1]} />;
  }

  return <Redirect href="/(app)/circles" />;
}
