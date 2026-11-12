import { useMyCircleAllowance } from "@/hooks/usePlus";
import { useMyVerificationStatus } from "@/hooks/useVerification";

// Mirrors public.can_host() and create_circle (migration 0074), which are what the
// database enforces: a verified ID to host (add events to circles you run), and room
// under your membership's circle count to start another circle.
export function useCanHost(userId: string | undefined) {
  const { data: verification, isLoading: verificationLoading } = useMyVerificationStatus(userId);
  const { data: allowance, isLoading: allowanceLoading } = useMyCircleAllowance(userId);
  const verified = verification?.status === "verified";

  return {
    isLoading: verificationLoading || allowanceLoading,
    verified,
    canHost: verified,
    canStartCircle: verified && !!allowance && allowance.owned < allowance.maxCircles,
    allowance,
  };
}
