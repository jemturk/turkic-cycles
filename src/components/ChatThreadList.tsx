import { useMemo, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { formatDistanceToNowStrict } from "date-fns";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";

import { Text } from "@/components/Text";
import { useSession } from "@/hooks/useSession";
import { useMessageThreads } from "@/hooks/useChat";
import { useCirclePostThreads } from "@/hooks/useCirclePosts";
import { useTypingMatches } from "@/hooks/useTypingMatches";
import { Avatar } from "@/components/Avatar";
import { RefreshableScrollView } from "@/components/RefreshableScrollView";
import { EmptyState } from "@/components/EmptyState";
import { RowsSkeleton } from "@/components/Skeleton";
import { FadeIn } from "@/components/FadeIn";
import { useIsOnline } from "@/hooks/useIsOnline";
import { CIRCLE_TOPIC_COLORS, CIRCLE_TOPIC_ICONS } from "@/constants/circles";
import type { MessageThread } from "@/api/chat";
import type { CirclePostThread } from "@/api/circlePosts";

// How many messages are waiting, in a small amber pill (the Figma unread badge).
function UnreadCount({ count }: { count: number }) {
  return (
    <View className="h-5 min-w-[20px] items-center justify-center rounded-full bg-citron-300 px-1.5">
      <Text className="text-[11px] font-bold text-ink-900">{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

// A circle's coloured topic tile, standing in for a person's avatar on an announcement
// row -- the same colours the Circles list and circle header use.
function CircleTile({ topic, size }: { topic: CirclePostThread["topic"]; size: number }) {
  const colors = CIRCLE_TOPIC_COLORS[topic];
  return (
    <View
      className={`items-center justify-center rounded-full ${colors.bg}`}
      style={{ width: size, height: size }}
    >
      <Ionicons name={CIRCLE_TOPIC_ICONS[topic]} size={Math.round(size * 0.46)} color={colors.fg} />
    </View>
  );
}

// One Inbox row: a 1:1 conversation ("match") or a circle's announcements ("circle").
type ListRow =
  | { kind: "match"; at: string; thread: MessageThread }
  | { kind: "circle"; at: string; thread: CirclePostThread };

// The conversation list: the whole Inbox on a phone (one grouped list), and the left
// pane beside the open conversation on desktop web (chat/_layout.tsx: compact rows),
// where activeMatchId highlights the one that's open. It holds both the direct
// conversations and each joined circle's announcements.
export function ChatThreadList({
  activeMatchId,
  onOpen,
  onOpenCircle,
  compact = false,
  className = "flex-1 px-6 pt-4",
  header,
  footer,
  search = "",
  scope = "all",
  circleNames,
}: {
  activeMatchId?: string;
  onOpen: (matchId: string) => void;
  /** Open a circle's announcement feed. */
  onOpenCircle?: (circleId: string) => void;
  compact?: boolean;
  className?: string;
  /** Phone only: a block above the list, inside the scroll (e.g. the screen's
   *  headline + subtitle), so it scrolls away with the conversations. */
  header?: ReactNode;
  /** Phone only: a block below the list, shown once there are conversations. */
  footer?: ReactNode;
  /** Phone only: filters the list by name / last message (case-insensitive). */
  search?: string;
  /** Phone only: "people" = direct matches, "circles" = circle-originated matches and
   *  circle announcements. */
  scope?: "all" | "people" | "circles";
  /** circleId -> circle name, for the small label under a circle-originated match. */
  circleNames?: Map<string, string>;
}) {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: threads, refetch, isRefetching, isError } = useMessageThreads(userId);
  const { data: circleThreads } = useCirclePostThreads(userId);
  const online = useIsOnline();
  const matchIds = useMemo(() => (threads ?? []).map((thread) => thread.matchId), [threads]);
  const typing = useTypingMatches(matchIds, userId);

  // The merged, filtered, newest-first list. Desktop (compact) has no scope tabs or
  // search box, so it shows everything; the phone applies the active scope and query.
  const rows = useMemo<ListRow[]>(() => {
    const q = search.trim().toLowerCase();
    const matchRows: ListRow[] = (threads ?? [])
      .filter((thread) => {
        if (compact) return true;
        if (scope === "people" && thread.circleId) return false;
        if (scope === "circles" && !thread.circleId) return false;
        if (!q) return true;
        return (
          thread.otherDisplayName.toLowerCase().includes(q) ||
          (thread.lastMessageBody ?? "").toLowerCase().includes(q)
        );
      })
      .map((thread) => ({ kind: "match", at: thread.lastMessageAt, thread }));

    const circleRows: ListRow[] = (circleThreads ?? [])
      .filter(() => compact || scope !== "people")
      .filter((thread) => {
        if (compact || !q) return true;
        return thread.circleName.toLowerCase().includes(q) || thread.lastBody.toLowerCase().includes(q);
      })
      .map((thread) => ({ kind: "circle", at: thread.lastAt, thread }));

    return [...matchRows, ...circleRows].sort((a, b) => (a.at < b.at ? 1 : -1));
  }, [compact, threads, circleThreads, search, scope]);

  const hasAny = (threads?.length ?? 0) + (circleThreads?.length ?? 0) > 0;
  // Both queries resolved (even to empty); until then the empty state shows a skeleton
  // rather than "no conversations".
  const resolved = threads !== undefined && circleThreads !== undefined;

  // While they're typing, "typing…" (as in the conversation's header) stands in for
  // the last message.
  function typingLine() {
    return (
      <Text className="text-sm font-medium text-primary-600 dark:text-primary-400" numberOfLines={1}>
        {t("chat.typing")}
      </Text>
    );
  }

  // Desktop web's left pane: compact rows, the open one highlighted.
  function renderCompactMatchRow(thread: MessageThread) {
    const active = thread.matchId === activeMatchId;
    return (
      <Pressable
        key={`m:${thread.matchId}`}
        aria-current={active ? "page" : undefined}
        className={`flex-row items-center gap-3 rounded-[14px] p-3 ${
          active ? "bg-primary-100 dark:bg-ink-700" : "web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
        }`}
        onPress={() => onOpen(thread.matchId)}
      >
        <Avatar uri={thread.otherAvatarUrl} name={thread.otherDisplayName} size={48} />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
            {thread.otherDisplayName}
          </Text>
          {typing.has(thread.matchId) ? (
            typingLine()
          ) : (
            <Text className="text-sm text-ink-700 dark:text-ink-200" numberOfLines={1}>
              {thread.lastMessageBody}
            </Text>
          )}
        </View>
        {thread.unreadCount > 0 ? (
          <UnreadCount count={thread.unreadCount} />
        ) : (
          <Text className="text-xs text-ink-700 dark:text-ink-200">
            {formatDistanceToNowStrict(new Date(thread.lastMessageAt), { addSuffix: false })}
          </Text>
        )}
      </Pressable>
    );
  }

  function renderCompactCircleRow(thread: CirclePostThread) {
    return (
      <Pressable
        key={`c:${thread.circleId}`}
        className="flex-row items-center gap-3 rounded-[14px] p-3 web:hover:bg-primary-100/40 dark:web:hover:bg-ink-700"
        onPress={() => onOpenCircle?.(thread.circleId)}
      >
        <CircleTile topic={thread.topic} size={48} />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
            {thread.circleName}
          </Text>
          <Text className="text-sm text-ink-700 dark:text-ink-200" numberOfLines={1}>
            {thread.lastBody}
          </Text>
        </View>
        {thread.unreadCount > 0 ? (
          <UnreadCount count={thread.unreadCount} />
        ) : (
          <Text className="text-xs text-ink-700 dark:text-ink-200">
            {formatDistanceToNowStrict(new Date(thread.lastAt), { addSuffix: false })}
          </Text>
        )}
      </Pressable>
    );
  }

  // Phone rows: a flat list straight on the page -- a hairline between rows, no card
  // and no leading tile, matching the Figma "Conversations" layout.
  function renderMatchRow(thread: MessageThread, first: boolean) {
    const label = thread.circleId ? circleNames?.get(thread.circleId) : null;
    return (
      <Pressable
        key={`m:${thread.matchId}`}
        onPress={() => onOpen(thread.matchId)}
        className={`flex-row items-center gap-3 py-3.5 ${first ? "" : "border-t border-[#E8E6E0] dark:border-ink-700"}`}
      >
        <Avatar uri={thread.otherAvatarUrl} name={thread.otherDisplayName} size={52} />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
            {thread.otherDisplayName}
          </Text>
          {typing.has(thread.matchId) ? (
            typingLine()
          ) : (
            <Text
              className={`text-sm ${
                thread.unreadCount > 0 ? "font-medium text-ink-900 dark:text-ink-50" : "text-ink-700 dark:text-ink-200"
              }`}
              numberOfLines={1}
            >
              {thread.lastMessageBody}
            </Text>
          )}
          {label ? (
            <Text className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-600" numberOfLines={1}>
              {label}
            </Text>
          ) : null}
        </View>
        <View className="items-end gap-1.5">
          <Text
            className={`text-xs ${thread.unreadCount > 0 ? "font-semibold text-ink-900 dark:text-ink-50" : "text-ink-400 dark:text-ink-300"}`}
          >
            {formatDistanceToNowStrict(new Date(thread.lastMessageAt), { addSuffix: false })}
          </Text>
          {thread.unreadCount > 0 ? <UnreadCount count={thread.unreadCount} /> : <View className="h-5" />}
        </View>
      </Pressable>
    );
  }

  function renderCircleRow(thread: CirclePostThread, first: boolean) {
    return (
      <Pressable
        key={`c:${thread.circleId}`}
        onPress={() => onOpenCircle?.(thread.circleId)}
        className={`flex-row items-center gap-3 py-3.5 ${first ? "" : "border-t border-[#E8E6E0] dark:border-ink-700"}`}
      >
        <CircleTile topic={thread.topic} size={52} />
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-bold text-ink-900 dark:text-ink-50" numberOfLines={1}>
            {thread.circleName}
          </Text>
          <Text
            className={`text-sm ${
              thread.unreadCount > 0 ? "font-medium text-ink-900 dark:text-ink-50" : "text-ink-700 dark:text-ink-200"
            }`}
            numberOfLines={1}
          >
            {thread.lastBody}
          </Text>
          <Text className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400" numberOfLines={1}>
            {t("chat.circleThreadTag")}
          </Text>
        </View>
        <View className="items-end gap-1.5">
          <Text
            className={`text-xs ${thread.unreadCount > 0 ? "font-semibold text-ink-900 dark:text-ink-50" : "text-ink-400 dark:text-ink-300"}`}
          >
            {formatDistanceToNowStrict(new Date(thread.lastAt), { addSuffix: false })}
          </Text>
          {thread.unreadCount > 0 ? <UnreadCount count={thread.unreadCount} /> : <View className="h-5" />}
        </View>
      </Pressable>
    );
  }

  // Nothing to list: no chats yet, or (with nothing saved on the device) offline or
  // failed to load -- told apart, so a lost connection never reads as "no chats".
  // Still loading: placeholder rows.
  function renderEmpty() {
    const label = !online
      ? t("chat.offlineEmpty")
      : isError && !threads
        ? t("chat.loadFailed")
        : resolved
          ? t("chat.empty")
          : null;
    if (!label) return compact ? <RowsSkeleton rows={6} avatar={48} bare /> : <RowsSkeleton />;
    if (compact) return <Text className="px-2 text-base text-ink-700 dark:text-ink-200">{label}</Text>;
    return (
      <EmptyState icon={!online || !threads ? "cloud-offline-outline" : "chatbubbles-outline"} label={label} className="py-24" />
    );
  }

  return (
    <RefreshableScrollView
      refreshing={isRefetching}
      onRefresh={refetch}
      className={className}
      contentContainerClassName={compact ? "gap-1 pb-6" : "pb-10"}
      showsVerticalScrollIndicator={!compact}
    >
      {!compact && header ? header : null}
      {!hasAny ? (
        renderEmpty()
      ) : compact ? (
        <FadeIn style={{ gap: 4 }}>
          {rows.map((row) =>
            row.kind === "match" ? renderCompactMatchRow(row.thread) : renderCompactCircleRow(row.thread)
          )}
        </FadeIn>
      ) : rows.length === 0 ? (
        // Have conversations, but none match the search or the active scope tab.
        <EmptyState icon="search-outline" label={t("chat.noMatches")} className="py-16" />
      ) : (
        <FadeIn>
          {rows.map((row, index) =>
            row.kind === "match"
              ? renderMatchRow(row.thread, index === 0)
              : renderCircleRow(row.thread, index === 0)
          )}
        </FadeIn>
      )}
      {!compact && footer && hasAny ? footer : null}
    </RefreshableScrollView>
  );
}
