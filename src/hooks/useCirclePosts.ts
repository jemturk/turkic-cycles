import { useCallback, useEffect } from "react";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/api/client";
import {
  listCirclePostThreads,
  listCirclePosts,
  postCircleAnnouncement,
  markCircleRead,
} from "@/api/circlePosts";

// The circles (that this member belongs to) with announcements, as Inbox rows. Like
// useMessageThreads, it refetches on focus so a newly posted announcement shows when
// the Inbox is next opened.
export function useCirclePostThreads(userId: string | undefined) {
  const query = useQuery({
    queryKey: ["circlePostThreads", userId],
    queryFn: () => listCirclePostThreads(userId as string),
    enabled: !!userId,
  });

  // Memoized for the same reason as useNewConnections (see useChat.ts).
  useFocusEffect(
    useCallback(() => {
      if (userId) query.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId])
  );

  return query;
}

// A circle's announcement feed, kept live: any post added or removed in this circle
// (realtime only delivers rows RLS lets this member read) refreshes it.
export function useCirclePosts(circleId: string | undefined) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["circlePosts", circleId],
    queryFn: () => listCirclePosts(circleId as string),
    enabled: !!circleId,
  });

  useEffect(() => {
    if (!circleId) return;
    const channel = supabase
      .channel(`circlePosts:${circleId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "circle_posts", filter: `circle_id=eq.${circleId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ["circlePosts", circleId] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [circleId, queryClient]);

  return query;
}

export function useCreateCirclePost(circleId: string | undefined, userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => postCircleAnnouncement(circleId as string, userId as string, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["circlePosts", circleId] });
      queryClient.invalidateQueries({ queryKey: ["circlePostThreads", userId] });
    },
  });
}

export function useMarkCircleRead(circleId: string | undefined, userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markCircleRead(circleId as string, userId as string),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["circlePostThreads", userId] });
    },
  });
}
