import { supabase } from "@/api/client";
import type { Tables } from "@/types/database";
import type { CircleTopic } from "@/constants/circles";

export type CirclePost = Tables<"circle_posts">;

// A post with its author's name and photo for the feed. author_id references
// auth.users and profiles.id references auth.users independently -- there's no direct
// FK between circle_posts and profiles, so (as with circle_members) the author
// profiles are a second query rather than a PostgREST embed.
export type CirclePostWithAuthor = CirclePost & {
  authorName: string;
  authorAvatarUrl: string | null;
};

// A circle's announcements as a conversation-like summary for the Inbox list: the
// circle's name and topic (for its coloured tile), the latest announcement, and how
// many are unread for this member (posts newer than their read watermark, not their
// own).
export type CirclePostThread = {
  kind: "circle";
  circleId: string;
  circleName: string;
  topic: CircleTopic;
  lastBody: string;
  lastAt: string;
  unreadCount: number;
};

export async function listCirclePostThreads(userId: string): Promise<CirclePostThread[]> {
  const { data: memberships, error: memberError } = await supabase
    .from("circle_members")
    .select("circle_id")
    .eq("user_id", userId);
  if (memberError) throw memberError;
  const circleIds = (memberships ?? []).map((m) => m.circle_id);
  if (circleIds.length === 0) return [];

  const [{ data: posts, error: postError }, { data: reads, error: readError }] = await Promise.all([
    supabase
      .from("circle_posts")
      .select("circle_id, author_id, body, created_at")
      .in("circle_id", circleIds)
      .order("created_at", { ascending: true }),
    supabase.from("circle_post_reads").select("circle_id, read_at").eq("user_id", userId),
  ]);
  if (postError) throw postError;
  if (readError) throw readError;
  if (!posts || posts.length === 0) return [];

  const readAt = new Map((reads ?? []).map((r) => [r.circle_id, r.read_at] as [string, string]));
  const circleIdsWithPosts = Array.from(new Set(posts.map((p) => p.circle_id)));

  const { data: circles, error: circleError } = await supabase
    .from("circles")
    .select("id, name, topic")
    .in("id", circleIdsWithPosts);
  if (circleError) throw circleError;
  const circleById = new Map((circles ?? []).map((c) => [c.id, c]));

  // Posts are ascending, so the last one seen for a circle is its newest -- the preview.
  const byCircle = new Map<string, CirclePostThread>();
  for (const post of posts) {
    const circle = circleById.get(post.circle_id);
    if (!circle) continue;
    const since = readAt.get(post.circle_id);
    const isUnread = post.author_id !== userId && (!since || post.created_at > since);
    const existing = byCircle.get(post.circle_id);
    if (!existing) {
      byCircle.set(post.circle_id, {
        kind: "circle",
        circleId: post.circle_id,
        circleName: circle.name,
        topic: circle.topic as CircleTopic,
        lastBody: post.body,
        lastAt: post.created_at,
        unreadCount: isUnread ? 1 : 0,
      });
    } else {
      existing.lastBody = post.body;
      existing.lastAt = post.created_at;
      if (isUnread) existing.unreadCount += 1;
    }
  }
  return Array.from(byCircle.values()).sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1));
}

export async function listCirclePosts(circleId: string): Promise<CirclePostWithAuthor[]> {
  const { data: posts, error } = await supabase
    .from("circle_posts")
    .select("*")
    .eq("circle_id", circleId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  if (!posts || posts.length === 0) return [];

  const authorIds = Array.from(new Set(posts.map((p) => p.author_id)));
  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url")
    .in("id", authorIds);
  if (profileError) throw profileError;
  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  return posts.map((post) => ({
    ...post,
    authorName: profileById.get(post.author_id)?.display_name || "",
    authorAvatarUrl: profileById.get(post.author_id)?.avatar_url ?? null,
  }));
}

// Owners and moderators (and app admins) only -- the insert policy enforces it
// (migration 0076); the composer only shows for them.
export async function postCircleAnnouncement(circleId: string, authorId: string, body: string): Promise<CirclePost> {
  const { data, error } = await supabase
    .from("circle_posts")
    .insert({ circle_id: circleId, author_id: authorId, body: body.trim() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markCircleRead(circleId: string, userId: string) {
  const { error } = await supabase
    .from("circle_post_reads")
    .upsert({ circle_id: circleId, user_id: userId, read_at: new Date().toISOString() }, { onConflict: "circle_id,user_id" });
  if (error) throw error;
}
