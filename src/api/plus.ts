import { supabase } from "@/api/client";
import { loadPeople, type SavedPerson } from "@/api/discover";

// Premium is still a valid tier in the database (has_plus counts it), but nothing
// sells it for now: the app offers Free and Plus.
export type Tier = "free" | "plus" | "premium";

export type MySubscription = {
  tier: Tier;
  status: "active" | "past_due" | "canceled";
  currentPeriodEnd: string | null;
  // The one-time verification fee (migration 0074).
  verificationPurchased: boolean;
};

// Written only by the server (RevenueCat webhook / sync-subscription); the app reads it.
export async function getMySubscription(userId: string): Promise<MySubscription> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("tier, status, current_period_end, verification_purchased")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return {
    tier: (data?.tier ?? "free") as Tier,
    status: (data?.status ?? "active") as MySubscription["status"],
    currentPeriodEnd: data?.current_period_end ?? null,
    verificationPurchased: data?.verification_purchased ?? false,
  };
}

// Mirrors public.has_plus() (migration 0033), which is what actually gates the server.
export function hasPlus(subscription: MySubscription | undefined): boolean {
  if (!subscription || subscription.tier === "free" || subscription.status === "canceled") return false;
  return !subscription.currentPeriodEnd || new Date(subscription.currentPeriodEnd).getTime() > Date.now();
}

// After a purchase or restore: pull the new state from RevenueCat now rather than
// waiting for the webhook.
export async function syncMySubscription() {
  const { error } = await supabase.functions.invoke("sync-subscription", { method: "POST" });
  if (error) throw error;
}

// Named testers (tier_testers, migration 0056) can switch their own tier from Settings.
export async function isTierTester(): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_tier_tester");
  if (error) throw error;
  return data === true;
}

export async function setMyTestTier(tier: Tier) {
  const { error } = await supabase.rpc("set_my_test_tier", { p_tier: tier });
  if (error) throw error;
}

export async function setMyTestVerified(verified: boolean) {
  const { error } = await supabase.rpc("set_my_test_verified", { p_verified: verified });
  if (error) throw error;
}

export async function isOnPlusWaitlist(userId: string): Promise<boolean> {
  const { data, error } = await supabase.from("plus_waitlist").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function joinPlusWaitlist(userId: string) {
  // ignoreDuplicates: joining twice (two taps, two devices) is still just "joined".
  const { error } = await supabase
    .from("plus_waitlist")
    .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function leavePlusWaitlist(userId: string) {
  const { error } = await supabase.from("plus_waitlist").delete().eq("user_id", userId);
  if (error) throw error;
}

// Free for everyone: how many people liked you and are waiting on an answer.
export async function countIncomingLikes(): Promise<number> {
  const { data, error } = await supabase.rpc("count_incoming_likes");
  if (error) throw error;
  return data ?? 0;
}

// Whether Free's limits apply (migration 0074): off until Plus and the verification fee
// can be bought, and Free gets everything Plus does meanwhile.
export async function plusLimitsOn(): Promise<boolean> {
  const { data, error } = await supabase.rpc("plus_limits_on");
  if (error) throw error;
  return !!data;
}

// Likes left in the last 24 hours on Free; null = unlimited (Plus, or limits off).
export async function likesLeftToday(): Promise<number | null> {
  const { data, error } = await supabase.rpc("likes_left_today");
  if (error) throw error;
  return data ?? null;
}

// The circles you own, and how many your membership lets you run.
export async function getMyCircleAllowance(): Promise<{ owned: number; maxCircles: number }> {
  const { data, error } = await supabase.rpc("my_circle_allowance");
  if (error) throw error;
  const row = data?.[0];
  return { owned: row?.owned ?? 0, maxCircles: row?.max_circles ?? 1 };
}

// Failed verification checks so far: after 3, support (create-verification-session).
export async function countFailedVerificationChecks(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("verification_checks")
    .select("session_id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("outcome", "failed");
  if (error) throw error;
  return count ?? 0;
}

// The server's refusal of a like past Free's daily 20 (enforce_daily_likes, 0074).
export function isDailyLikeLimit(error: unknown): boolean {
  return (error as { message?: string } | null)?.message === "daily_like_limit";
}

// Plus, or everyone while the limits are off -- the server refuses otherwise. Newest first; each person's circleId is
// the deck they liked you in, so liking them back from their profile makes the match.
export async function listIncomingLikes(): Promise<SavedPerson[]> {
  const { data, error } = await supabase.rpc("list_incoming_likes");
  if (error) throw error;
  return loadPeople(new Map((data ?? []).map((row) => [row.user_id, row.circle_id])));
}
