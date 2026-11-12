import { router } from "expo-router";

import i18n from "@/i18n";
import { isDailyLikeLimit } from "@/api/plus";
import { confirmAlert, showAlert } from "@/lib/alert";

// A like or pass that didn't save. Free's daily like limit (migration 0074) says so,
// with Plus to lift it; anything else is the usual "couldn't save".
export async function explainSwipeFailure(error: unknown) {
  if (!isDailyLikeLimit(error)) {
    showAlert(i18n.t("discover.swipeFailed"));
    return;
  }
  const getPlus = await confirmAlert(i18n.t("discover.likeLimitTitle"), i18n.t("discover.likeLimitBody"), {
    confirmLabel: i18n.t("discover.likeLimitPlus"),
    cancelLabel: i18n.t("common.ok"),
  });
  if (getPlus) router.push("/(app)/plus");
}
