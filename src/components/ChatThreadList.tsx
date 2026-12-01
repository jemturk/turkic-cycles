import { useMemo, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { formatDistanceToNowStrict } from "date-fns";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import { useSession } from "@/hooks/useSession";
import { useMessageThreads } from "@/hooks/useChat";
import { useTypingMatches } from "@/hooks/useTypingMatches";
import { Avatar } from "@/components/Avatar";
import { RefreshableScrollView } from "@/components/RefreshableScrollView";
import { EmptyState } from "@/components/EmptyState";
import { RowsSkeleton } from "@/components/Skeleton";
import { FadeIn } from "@/components/FadeIn";
import { useIsOnline } from "@/hooks/useIsOnline";
import type { MessageThread } from "@/api/chat";

// How many messages are waiting, in a small amber pill (the Figma unread badge).
function UnreadCount({ count }: { count: number }) {
  return (
    <View className="h-5 min-w-[20px] items-center justify-center rounded-full bg-citron-300 px-1.5">
      <Text className="text-[11px] font-bold text-ink-900">{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

// The conversation list: the whole Chat screen on a phone (one grouped list), and the
// left pane beside the open conversation on desktop web (chat/_layout.tsx: compact
// rows), where activeMatchId highlights the one that's open.
export function ChatThreadList({
  activeMatchId,
  onOpen,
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
  compact?: boolean;
  className?: string;
  /** Phone only: a block above the list, inside the scroll (e.g. the screen's
   *  headline + subtitle), so it scrolls away with the conversations. */
  header?: ReactNode;
  /** Phone only: a block below the list, shown once there are conversations. */
  footer?: ReactNode;
  /** Phone only: filters the list by name / last message (case-insensitive). */
  search?: string;
  /** Phone only: "people" = direct matches, "circles" = matched within a circle. */
  scope?: "all" | "people" | "circles";
  /** circleId -> circle name, for the small label under a circle conversation. */
  circleNames?: Map<string, string>;
}) {
  const { t } = useTranslation();
  const { session } = useSession();
  const { data: threads, refetch, isRefetching, isError } = useMessageThreads(session?.user.id);
  const online = useIsOnline();
  const matchIds = useMemo(() => (threads ?? []).map((thread) => thread.matchId), [threads]);
  const typing = useTypingMatches(matchIds, session?.user.id);

  // Phone: the list after the scope tabs and search box. Desktop (compact) never
  // filters -- it has neither control -- so it keeps the full list.
  const filtered = useMemo(() => {
    if (compact || !threads) return threads ?? [];
    const q = search.trim().toLowerCase();
    return threads.filter((thread) => {
      if (scope === "people" && thread.circleId) return false;
      if (scope === "circles" && !thread.circleId) return false;
      if (!q) return true;
      return (
        thread.otherDisplayName.toLowerCase().includes(q) ||
        (thread.lastMessageBody ?? "").toLowerCase().includes(q)
      );
    });
  }, [compact, threads, search, scope]);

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
  function renderCompactRow(thread: MessageThread) {
    const active = thread.matchId === activeMatchId;
    return (
      <Pressable
        key={thread.matchId}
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

  // Nothing to list: no chats yet, or (with nothing saved on the device) offline or
  // failed to load -- told apart, so a lost connection never reads as "no chats".
  // Still loading: placeholder rows.
  function renderEmpty() {
    const label = !online
      ? t("chat.offlineEmpty")
      : isError && !threads
        ? t("chat.loadFailed")
        : threads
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
      {!threads || threads.length === 0 ? (
        renderEmpty()
      ) : compact ? (
        <FadeIn style={{ gap: 4 }}>{threads.map(renderCompactRow)}</FadeIn>
      ) : filtered.length === 0 ? (
        // Have conversations, but none match the search or the active scope tab.
        <EmptyState icon="search-outline" label={t("chat.noMatches")} className="py-16" />
      ) : (
        // Phone: a flat list straight on the page -- a hairline between rows, no card
        // and no leading tile, matching the Figma "Conversations" layout.
        <FadeIn>
          {filtered.map((thread, index) => {
            const label = thread.circleId ? circleNames?.get(thread.circleId) : null;
            return (
              <Pressable
                key={thread.matchId}
                onPress={() => onOpen(thread.matchId)}
                className={`flex-row items-center gap-3 py-3.5 ${
                  index > 0 ? "border-t border-[#E8E6E0] dark:border-ink-700" : ""
                }`}
              >
                <Avatar uri={thread.otherAvatarUrl} name={thread.otherDisplayName} size={52} />
                <View className="flex-1 gap-0.5">
                  <Text
                    className="text-base font-bold text-ink-900 dark:text-ink-50"
                    numberOfLines={1}
                  >
                    {thread.otherDisplayName}
                  </Text>
                  {typing.has(thread.matchId) ? (
                    typingLine()
                  ) : (
                    <Text
                      className={`text-sm ${
                        thread.unreadCount > 0
                          ? "font-medium text-ink-900 dark:text-ink-50"
                          : "text-ink-700 dark:text-ink-200"
                      }`}
                      numberOfLines={1}
                    >
                      {thread.lastMessageBody}
                    </Text>
                  )}
                  {label ? (
                    <Text
                      className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-600"
                      numberOfLines={1}
                    >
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
          })}
        </FadeIn>
      )}
      {!compact && footer && threads && threads.length > 0 ? footer : null}
    </RefreshableScrollView>
  );
}
