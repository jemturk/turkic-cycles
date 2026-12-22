import { useMemo, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { ChatThreadList } from "@/components/ChatThreadList";
import { ChatBubblesIcon } from "@/components/ChatBubblesIcon";
import { useWideLayout } from "@/hooks/useWideLayout";
import { useSession } from "@/hooks/useSession";
import { useNewConnections } from "@/hooks/useChat";
import { useIncomingLikesCount } from "@/hooks/usePlus";
import { useCircles } from "@/hooks/useCircles";
import { Headline } from "@/components/design";

type Scope = "all" | "people" | "circles";
const SCOPES: Scope[] = ["all", "people", "circles"];

export default function Chat() {
  const { t } = useTranslation();
  const wide = useWideLayout();
  const { session } = useSession();
  const userId = session?.user.id;
  // Matches you haven't messaged yet -- the "new hellos" waiting to be opened.
  const { data: newConnections } = useNewConnections(userId);
  const { data: likesCount } = useIncomingLikesCount(userId);
  const { data: circles } = useCircles();
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<Scope>("all");

  const newCount = newConnections?.length ?? 0;
  // circleId -> name, so a circle conversation can show which circle it came from.
  const circleNames = useMemo(
    () => new Map((circles ?? []).map((c) => [c.id, c.name] as [string, string])),
    [circles]
  );

  // Desktop: the list is already the left pane (chat/_layout.tsx), so this is the
  // empty right pane until a conversation is picked.
  if (wide) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-white px-8 dark:bg-ink-800">
        <ChatBubblesIcon size={48} />
        <Text className="text-center text-base text-ink-700 dark:text-ink-200">{t("chat.selectConversation")}</Text>
      </View>
    );
  }

  const header = (
    <View className="gap-3 pb-1">
      <View className="gap-1">
        <Headline>{t("design.chatHeadline")}</Headline>
        <Text className="text-base text-ink-400 dark:text-ink-300">{t("design.chatSub")}</Text>
      </View>

      {/* Flat search field -- a light pill, no shadow, as in the Figma. */}
      <View className="flex-row items-center gap-2 rounded-full border border-[#E8E6E0] bg-white px-4 dark:border-ink-700 dark:bg-ink-800">
        <Ionicons name="search-outline" size={18} color="#A0A1AA" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t("chat.searchPlaceholder")}
          placeholderTextColor="#A0A1AA"
          className="h-11 flex-1 text-base text-ink-900 dark:text-ink-50"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {/* All / People (direct matches) / Circles (matched within a circle). */}
      <View className="flex-row gap-2">
        {SCOPES.map((s) => {
          const selected = scope === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="button"
              aria-selected={selected}
              onPress={() => setScope(s)}
              className={`rounded-full px-4 py-1.5 ${selected ? "bg-primary-500" : ""}`}
            >
              <Text
                className={
                  selected ? "text-sm font-bold text-white" : "text-sm font-semibold text-ink-400 dark:text-ink-300"
                }
              >
                {t(`chat.scope.${s}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  // Below the list, as in the Figma: a reassurance banner, then the pending
  // connection requests ("new hellos").
  const footer = (
    <View className="gap-3 pt-4">
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/(app)/settings/safety")}
        className="rounded-[22px] bg-primary-100 px-5 py-4 dark:bg-ink-800 web:hover:opacity-95"
      >
        <Text className="font-display text-base text-ink-900 dark:text-ink-50">{t("chat.comfortTitle")}</Text>
        <Text className="mt-0.5 text-sm text-ink-700 dark:text-ink-200">{t("chat.comfortSub")}</Text>
      </Pressable>

      {newCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t("chat.newHellos")}, ${newCount}`}
          onPress={() => router.push("/(app)/connections?tab=matched")}
          className="flex-row items-center justify-between gap-3 rounded-[22px] bg-primary-600 px-5 py-4 dark:bg-ink-800 web:hover:opacity-95"
        >
          <View className="flex-1">
            <Text className="font-display text-base text-white">{t("chat.newHellos")}</Text>
            <Text className="mt-0.5 text-sm text-primary-100">{t("chat.newHellosSub")}</Text>
          </View>
          <View className="h-7 min-w-[28px] items-center justify-center rounded-full bg-citron-300 px-2">
            <Text className="text-sm font-bold text-ink-900">{newCount > 99 ? "99+" : newCount}</Text>
          </View>
        </Pressable>
      ) : null}

      {/* Who likes you (Plus) -- moved here from the old Connections tab. */}
      {(likesCount ?? 0) > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(app)/connections?tab=likes")}
          className="flex-row items-center justify-between gap-3 rounded-[22px] border border-[#E8E6E0] bg-white px-5 py-4 dark:border-ink-700 dark:bg-ink-800 web:hover:opacity-95"
        >
          <View className="flex-1">
            <Text className="font-display text-base text-ink-900 dark:text-ink-50">{t("connections.seeWhoLikesYou")}</Text>
            <Text className="mt-0.5 text-sm text-ink-400 dark:text-ink-300">
              {t("connections.likesTeaser", { count: likesCount ?? 0 })}
            </Text>
          </View>
          <View className="h-7 min-w-[28px] items-center justify-center rounded-full bg-accent-500 px-2">
            <Text className="text-sm font-bold text-white">{(likesCount ?? 0) > 99 ? "99+" : likesCount}</Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950" edges={["left", "right"]}>
      <ChatThreadList
        onOpen={(matchId) => router.push(`/(app)/chat/${matchId}`, { withAnchor: true })}
        onOpenCircle={(circleId) => router.push(`/(app)/chat/circle/${circleId}`, { withAnchor: true })}
        header={header}
        footer={footer}
        search={search}
        scope={scope}
        circleNames={circleNames}
      />
    </SafeAreaView>
  );
}
