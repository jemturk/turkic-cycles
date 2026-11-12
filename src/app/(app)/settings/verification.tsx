import { useCallback } from "react";
import { Linking, Platform, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import * as WebBrowser from "expo-web-browser";

import { Text } from "@/components/Text";
import { useSession } from "@/hooks/useSession";
import { useMyVerificationStatus, useStartVerification } from "@/hooks/useVerification";
import {
  useFailedVerificationChecks,
  useGetsPlus,
  useMySubscription,
  usePurchaseVerificationFee,
  useVerificationFeePrice,
} from "@/hooks/usePlus";
import { LEGAL_CONTACT } from "@/constants/legal";
import { Button } from "@/components/Button";
import { SubPage, Card, Group, Item, Note } from "@/components/SettingsUI";
import { showAlert } from "@/lib/alert";

// Identity verification with Stripe Identity: a photo of a government ID and a live
// selfie, checked by Stripe on its own page. The result comes back through
// stripe-identity-webhook, so this screen only starts the check and shows the status:
//   unverified / failed -> the two steps and a button to start (again);
//   pending             -> "checking", with a button to finish an interrupted check;
//   verified            -> the badge.
// A check is included with Plus, or a one-time fee on Free (migration 0074; free for
// everyone while Plus isn't on sale). After 3 failed checks, support.
// The status is re-read whenever the screen is shown, e.g. on coming back from Stripe.
export default function Verification() {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: verification, refetch, isLoading } = useMyVerificationStatus(userId);
  const start = useStartVerification(userId);
  const getsPlus = useGetsPlus(userId);
  const { data: subscription } = useMySubscription(userId);
  const { data: failedChecks, refetch: refetchFailed } = useFailedVerificationChecks(userId);
  const { data: feePrice } = useVerificationFeePrice(userId);
  const buyFee = usePurchaseVerificationFee(userId);

  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchFailed();
    }, [refetch, refetchFailed])
  );

  const status = verification?.status ?? "unverified";
  const triesLeft = Math.max(0, 3 - (failedChecks ?? 0));
  // Plus (or everyone while Plus isn't on sale), or the fee already paid.
  const paidFor = !!getsPlus || !!subscription?.verificationPurchased;

  async function payFeeThenVerify() {
    try {
      if ((await buyFee.mutateAsync()) === "purchased") await verify();
    } catch (error) {
      showAlert(t("settings.verificationScreen.feeFailed"), (error as Error).message);
    }
  }

  async function verify() {
    try {
      const url = await start.mutateAsync(Platform.OS === "web" ? "web" : "app");
      if (Platform.OS === "web") {
        // Stripe brings them back to this screen when they're done.
        window.location.href = url;
        return;
      }
      // An in-app browser; when it's closed, the result is usually already in.
      await WebBrowser.openBrowserAsync(url);
      refetch();
    } catch (error) {
      showAlert(t("settings.verificationScreen.startFailed"), (error as Error).message);
    }
  }

  const steps = (
    <Group>
      <Item
        icon="card-outline"
        title={t("settings.verificationScreen.idTitle")}
        subtitle={t("settings.verificationScreen.idBody")}
      />
      <Item
        icon="person-outline"
        title={t("settings.verificationScreen.selfieTitle")}
        subtitle={t("settings.verificationScreen.selfieBody")}
      />
    </Group>
  );

  return (
    // Not "unverified" until it's known: a verified member shouldn't see Start first.
    <SubPage
      title={t("settings.verificationScreen.heading")}
      subtitle={t("settings.verificationScreen.subheading")}
      loading={!userId || isLoading || getsPlus === undefined}
    >
      {status === "verified" ? (
        <Card>
          <View className="flex-row items-center gap-3">
            <Ionicons name="shield-checkmark" size={28} color="#2C8B80" />
            <Text className="flex-1 font-display text-lg text-ink-900 dark:text-ink-50">
              {t("settings.verificationScreen.verifiedBody")}
            </Text>
          </View>
        </Card>
      ) : status === "pending" ? (
        <>
          <Card>
            <Text className="font-display text-lg text-ink-900 dark:text-ink-50">
              {t("settings.verificationScreen.pendingReview")}
            </Text>
            <Text className="-mt-2 text-sm text-ink-700 dark:text-ink-200">
              {t("settings.verificationScreen.pendingBody")}
            </Text>
          </Card>
          <Button
            variant="secondary"
            label={start.isPending ? t("settings.verificationScreen.submitting") : t("settings.verificationScreen.resume")}
            disabled={start.isPending}
            onPress={verify}
          />
        </>
      ) : triesLeft === 0 ? (
        // Three failed checks: support takes it from here.
        <>
          <Note icon="alert-circle-outline" tone="warning">
            {t("settings.verificationScreen.triesUsed")}
          </Note>
          <Button
            variant="secondary"
            label={t("settings.helpScreen.emailButton")}
            onPress={() => Linking.openURL(`mailto:${LEGAL_CONTACT}`)}
          />
        </>
      ) : (
        <>
          {status === "failed" ? (
            <Note icon="alert-circle-outline" tone="warning">
              {`${t("settings.verificationScreen.failedBody")} ${t("settings.verificationScreen.triesLeft", { count: triesLeft })}`}
            </Note>
          ) : null}
          {steps}
          <Note icon="lock-closed-outline">{t("settings.verificationScreen.disclaimer")}</Note>
          {paidFor ? (
            <Button
              label={
                start.isPending
                  ? t("settings.verificationScreen.submitting")
                  : status === "failed"
                    ? t("settings.verificationScreen.retry")
                    : t("settings.verificationScreen.submit")
              }
              disabled={start.isPending}
              onPress={verify}
            />
          ) : (
            // Free, with Plus on sale: Plus, or the one-time fee where the store sells it.
            <>
              <Card>
                <Text className="text-base text-ink-700 dark:text-ink-200">
                  {feePrice
                    ? t("settings.verificationScreen.howToPay", { price: feePrice })
                    : t("settings.verificationScreen.howToPayPlusOnly")}
                </Text>
              </Card>
              <Button label={t("settings.verificationScreen.getPlus")} onPress={() => router.push("/(app)/plus")} />
              {feePrice ? (
                <Button
                  variant="secondary"
                  label={
                    buyFee.isPending || start.isPending
                      ? t("settings.verificationScreen.submitting")
                      : t("settings.verificationScreen.payOnce", { price: feePrice })
                  }
                  disabled={buyFee.isPending || start.isPending}
                  onPress={payFeeThenVerify}
                />
              ) : null}
            </>
          )}
        </>
      )}
    </SubPage>
  );
}
