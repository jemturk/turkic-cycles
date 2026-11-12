import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  countFailedVerificationChecks,
  countIncomingLikes,
  getMyCircleAllowance,
  getMySubscription,
  hasPlus,
  isOnPlusWaitlist,
  isTierTester,
  setMyTestTier,
  setMyTestVerified,
  type Tier,
  joinPlusWaitlist,
  leavePlusWaitlist,
  likesLeftToday,
  listIncomingLikes,
  plusLimitsOn,
  syncMySubscription,
} from "@/api/plus";
import {
  getPlusPackages,
  getVerificationFeePrice,
  purchasePlusPackage,
  purchaseVerificationFee,
  purchasesAvailable,
  restorePurchases,
} from "@/lib/purchases";

export function useMySubscription(userId: string | undefined) {
  return useQuery({
    queryKey: ["subscription", userId],
    queryFn: () => getMySubscription(userId as string),
    enabled: !!userId,
  });
}

// undefined while loading, so callers don't flash the free state at a subscriber.
export function useHasPlus(userId: string | undefined): boolean | undefined {
  const { data } = useMySubscription(userId);
  return data ? hasPlus(data) : undefined;
}

export function usePlusLimitsOn(userId: string | undefined) {
  return useQuery({
    queryKey: ["plusLimitsOn"],
    queryFn: plusLimitsOn,
    enabled: !!userId,
    staleTime: 60 * 60 * 1000,
  });
}

// Whether someone gets what Plus includes: Plus, or everyone while Free's limits are
// off (migration 0074). undefined while either is loading.
export function useGetsPlus(userId: string | undefined): boolean | undefined {
  const subscribed = useHasPlus(userId);
  const { data: limitsOn } = usePlusLimitsOn(userId);
  if (subscribed || limitsOn === false) return true;
  return subscribed === undefined || limitsOn === undefined ? undefined : false;
}

// Whether the Likes tab lists people rather than the teaser.
export function useCanSeeLikes(userId: string | undefined): boolean | undefined {
  return useGetsPlus(userId);
}

// Likes left today on Free; null = unlimited.
export function useLikesLeftToday(userId: string | undefined) {
  return useQuery({
    queryKey: ["likesLeftToday", userId],
    queryFn: likesLeftToday,
    enabled: !!userId,
  });
}

export function useMyCircleAllowance(userId: string | undefined) {
  return useQuery({
    queryKey: ["circleAllowance", userId],
    queryFn: getMyCircleAllowance,
    enabled: !!userId,
  });
}

export function useFailedVerificationChecks(userId: string | undefined) {
  return useQuery({
    queryKey: ["failedVerificationChecks", userId],
    queryFn: () => countFailedVerificationChecks(userId as string),
    enabled: !!userId,
  });
}

// The one-time verification fee's price in this store; null when it can't be bought here.
export function useVerificationFeePrice(userId: string | undefined) {
  return useQuery({
    queryKey: ["verificationFeePrice", userId],
    queryFn: () => getVerificationFeePrice(userId as string),
    enabled: !!userId && purchasesAvailable,
    staleTime: 5 * 60 * 1000,
  });
}

export function useIsTierTester(userId: string | undefined) {
  return useQuery({
    queryKey: ["tierTester", userId],
    queryFn: isTierTester,
    enabled: !!userId,
  });
}

export function useSetMyTestTier(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tier: Tier) => setMyTestTier(tier),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["subscription", userId] }),
  });
}

export function useSetMyTestVerified(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (verified: boolean) => setMyTestVerified(verified),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["verificationStatus", userId] }),
  });
}

export function usePlusWaitlist(userId: string | undefined) {
  return useQuery({
    queryKey: ["plusWaitlist", userId],
    queryFn: () => isOnPlusWaitlist(userId as string),
    enabled: !!userId,
  });
}

export function useSetPlusWaitlist(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (join: boolean) => (join ? joinPlusWaitlist(userId as string) : leavePlusWaitlist(userId as string)),
    onSuccess: (_, join) => queryClient.setQueryData(["plusWaitlist", userId], join),
  });
}

export function usePlusPackages(userId: string | undefined) {
  return useQuery({
    queryKey: ["plusPackages", userId],
    queryFn: () => getPlusPackages(userId as string),
    enabled: !!userId && purchasesAvailable,
    staleTime: 5 * 60 * 1000,
  });
}

// Returns whether the user has Plus once the server has caught up.
function useAfterStoreChange(userId: string | undefined) {
  const queryClient = useQueryClient();
  return async () => {
    await syncMySubscription();
    const subscription = await queryClient.fetchQuery({
      queryKey: ["subscription", userId],
      queryFn: () => getMySubscription(userId as string),
      staleTime: 0,
    });
    queryClient.invalidateQueries({ queryKey: ["incomingLikes", userId] });
    return hasPlus(subscription);
  };
}

export function usePurchasePlus(userId: string | undefined) {
  const afterStoreChange = useAfterStoreChange(userId);
  return useMutation({
    mutationFn: async (packageId: string) => {
      const outcome = await purchasePlusPackage(userId as string, packageId);
      if (outcome === "purchased") await afterStoreChange();
      return outcome;
    },
  });
}

// Buys the verification fee, then has the server catch up so the check can start.
export function usePurchaseVerificationFee(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const outcome = await purchaseVerificationFee(userId as string);
      if (outcome === "purchased") {
        await syncMySubscription();
        await queryClient.invalidateQueries({ queryKey: ["subscription", userId] });
      }
      return outcome;
    },
  });
}

export function useRestorePurchases(userId: string | undefined) {
  const afterStoreChange = useAfterStoreChange(userId);
  return useMutation({
    mutationFn: async () => {
      await restorePurchases(userId as string);
      return afterStoreChange();
    },
  });
}

export function useIncomingLikesCount(userId: string | undefined) {
  return useQuery({
    queryKey: ["incomingLikesCount", userId],
    queryFn: countIncomingLikes,
    enabled: !!userId,
  });
}

// Only runs when useCanSeeLikes says so -- the server would refuse anyone else.
export function useIncomingLikes(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["incomingLikes", userId],
    queryFn: listIncomingLikes,
    enabled: !!userId && enabled,
  });
}
