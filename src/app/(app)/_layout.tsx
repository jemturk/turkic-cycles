import { useEffect } from "react";
import { Tabs, router, usePathname } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { useTranslation } from "react-i18next";
// Not part of expo-router's public API (no top-level @react-navigation/elements
// dependency exists in this project -- it's vendored inside expo-router itself),
// but the only way to reach the tab bar's underlying Pressable to kill the default
// Android ripple below. This path mirrors react-navigation's own package layout, so
// it's very unlikely to move within this SDK's lifetime.
import { PlatformPressable } from "expo-router/build/react-navigation/elements/PlatformPressable";

import { useSession } from "@/hooks/useSession";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useMarkDelivered } from "@/hooks/useMarkDelivered";
import { useUnreadMessageCount } from "@/hooks/useChat";
import { SearchOverlay } from "@/components/SearchOverlay";
import { OfflineBanner } from "@/components/OfflineBanner";
import { AppMark } from "@/components/AppMark";
import { CirclesIcon } from "@/components/CirclesIcon";
import { useSearchOverlay } from "@/stores/searchOverlay";
import { alertCoverRequired, useHasCover } from "@/hooks/useCoverGuard";
import { useWideLayout } from "@/hooks/useWideLayout";
import { DesktopSidebar, useSidebarWidth } from "@/components/DesktopSidebar";
import { SiteFooter } from "@/components/SiteFooter";
import { markSignedIn } from "@/lib/returningUser";

// The only screen reachable while the cover slot is empty: their own profile,
// where the gallery lives.
const COVER_SETUP_PATH = "/me";

// Tabs reached only by router.push (your profile, someone else's, Plus, Report): no
// button in the tab bar. Not href: null -- since Expo Router 58 that marks the tab
// hidden, and focusing a hidden tab redirects straight to the first visible one, so
// these screens bounced back the moment they opened.
const NO_TAB_BUTTON = { tabBarButton: () => null, tabBarItemStyle: { display: "none" as const } };

const TAB_ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
  discover: { active: "sparkles", inactive: "sparkles-outline" },
  events: { active: "calendar", inactive: "calendar-outline" },
  chat: { active: "chatbubble", inactive: "chatbubble-outline" },
  // The "You" tab -- a person, not a gear, since it's your space, not just settings.
  settings: { active: "person", inactive: "person-outline" },
};

// Circles' icon on the bottom bar is the app logo, in its own colors rather than the
// tint -- so it's dimmed instead of recolored when another tab is active. The round mark
// fills its whole box, so it's only a little larger than the other icons.
const LOGO_ICON_SIZE = 30;

// Desktop web: screens are phone-first, so on a wide window they get a readable
// column beside the sidebar rather than stretching edge to edge.
const WIDE_SCENE_MAX_WIDTH = 880;
// Circles (two columns), Connections and Discover (card grids) and Chat (two panes)
// are laid out for desktop, so they fill the space beside the sidebar instead.
const WIDE_GRID_SCENE_MAX_WIDTH = 1600;
// Settings is two columns of rows, against the sidebar like the other screens.
const WIDE_SETTINGS_SCENE_MAX_WIDTH = 1200;


export default function AppTabsLayout() {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { width: windowWidth } = useWindowDimensions();
  const sidebarWidth = useSidebarWidth();

  // Every tab's scene fills the whole area beside the sidebar with the page color --
  // the tabs are stacked, and a narrower, transparent-edged scene let the tab behind
  // it show through. The content's width limit is padding instead: centred, or
  // (align "start") kept against the sidebar with the slack on the right.
  function wideScene(maxWidth: number, align: "center" | "start" = "center") {
    const slack = Math.max(0, windowWidth - sidebarWidth - maxWidth);
    return {
      sceneStyle: {
        backgroundColor: isDark ? "#121216" : "#F6F5F1",
        paddingLeft: align === "center" ? slack / 2 : 0,
        paddingRight: align === "center" ? slack / 2 : slack,
      },
    };
  }
  const { t } = useTranslation();
  const { session, isLoading: sessionLoading } = useSession();
  // Signed out while in here -- in another browser tab, everywhere from another device,
  // or the session expired: back to the start rather than an empty shell (the saved
  // data is wiped on sign-out, queryClient.ts).
  const signedOut = !sessionLoading && !session;
  useEffect(() => {
    if (signedOut) router.replace("/");
  }, [signedOut]);
  // Also here, not only at the start (app/index.tsx): a web visit can open any page directly.
  const signedIn = !!session;
  useEffect(() => {
    if (signedIn) markSignedIn();
  }, [signedIn]);
  usePushNotifications(session?.user.id);
  useMarkDelivered(session?.user.id);
  const wide = useWideLayout();
  // Phone only: on a wide window the sidebar shows (and counts) it itself, and a
  // second count would open a second realtime channel of the same name.
  const unread = useUnreadMessageCount(wide ? undefined : session?.user.id);
  const searchOpen = useSearchOverlay((s) => s.open);
  const setSearchOpen = useSearchOverlay((s) => s.setOpen);

  // No cover photo = no Discover card, so the profile is the only place to be
  // until one is set. Catches every way out at once -- tab bar, deep links, the
  // browser's back button -- by bouncing back; the tab bar and the profile's own
  // back button also refuse up front (below, and in me/index.tsx) so there's no
  // flash of another screen.
  const hasCover = useHasCover(session?.user.id);
  const pathname = usePathname();
  // What shows past the tab bar's rounded corners: an open conversation's lighter
  // cream (chat/[matchId].tsx), else the page color.
  const inConversation = /^\/chat\/[^/]+/.test(pathname);
  const cornerColor = inConversation ? (isDark ? "#202126" : "#FBFAF7") : isDark ? "#121216" : "#F6F5F1";
  const coverMissing = hasCover === false;
  useEffect(() => {
    if (coverMissing && pathname !== COVER_SETUP_PATH) router.replace("/(app)/me");
  }, [coverMissing, pathname]);

  return (
    <>
      <Tabs
        backBehavior="history"
        // Wide web windows get a sidebar in place of the bottom tab bar (tabBarPosition
        // "left" below); everything else uses the default bar styled by tabBarStyle.
        tabBar={wide ? (props) => <DesktopSidebar {...props} /> : undefined}
        screenListeners={{
          tabPress: (e) => {
            if (coverMissing) {
              e.preventDefault();
              alertCoverRequired(t);
            }
          },
        }}
        screenOptions={({ route }) => ({
          headerShown: false,
          ...(wide
            ? {
                tabBarPosition: "left" as const,
                ...wideScene(WIDE_SCENE_MAX_WIDTH),
              }
            : null),
          // Light: emerald-500 on the white bar. Dark: emerald-400, so the active
          // icon/label reads on the dark-emerald pill and the dark bar.
          tabBarActiveTintColor: isDark ? "#3DBB89" : "#0D7A52",
          tabBarInactiveTintColor: isDark ? "#8A8B94" : "#A0A1AA",
          // A short label under each icon, the selected one in an emerald-tint pill.
          tabBarShowLabel: true,
          tabBarLabelStyle: { fontFamily: "Manrope_600SemiBold", fontSize: 11, marginTop: 2 },
          // Otherwise Android pushes the tab bar up on top of the keyboard while
          // typing (in Chat, Edit profile, ...), eating into the visible form.
          tabBarHideOnKeyboard: true,
          // The bar itself is square and painted in the color of the screen above it;
          // the white, rounded-top surface is tabBarBackground. Otherwise the space
          // outside the rounded corners showed whatever was behind the bar -- the
          // page cream -- which notched the lighter cream of a conversation.
          tabBarStyle: {
            height: 64 + insets.bottom,
            paddingBottom: insets.bottom + 6,
            paddingTop: 6,
            // Inline styles, not classNames -- React Navigation's tabBarStyle isn't
            // resolved through NativeWind, so dark mode has to be handled here in JS.
            backgroundColor: cornerColor,
            borderTopWidth: 0,
            elevation: 0,
          },
          tabBarBackground: () => (
            <View
              style={{
                flex: 1,
                backgroundColor: isDark ? "#2A2B31" : "#FFFFFF",
                borderTopWidth: 1,
                borderTopColor: isDark ? "#2A2B31" : "#ECEBE6",
              }}
            />
          ),
          tabBarIcon: ({ focused, color, size }) => {
            if (route.name === "circles") {
              // The sidebar already shows the logo at its top, so there Circles gets a
              // plain icon like the other sections.
              if (wide) return <CirclesIcon focused={focused} color={color} size={size} />;
              return (
                <View
                  className="items-center justify-center rounded-full"
                  style={{ width: 52, height: 30, backgroundColor: focused ? (isDark ? "#123D2C" : "#D6EEDF") : "transparent" }}
                >
                  <View style={{ opacity: focused ? 1 : 0.45 }}>
                    <AppMark size={LOGO_ICON_SIZE - 6} />
                  </View>
                </View>
              );
            }
            const icons = TAB_ICONS[route.name] ?? { active: "ellipse", inactive: "ellipse-outline" };
            return (
              <View
                className="items-center justify-center rounded-full"
                style={{ width: 52, height: 30, backgroundColor: focused ? (isDark ? "#123D2C" : "#D6EEDF") : "transparent" }}
              >
                <Ionicons name={focused ? icons.active : icons.inactive} size={size - 2} color={typeof color === "string" ? color : undefined} />
              </View>
            );
          },
          // Kills the default gray Android ripple blob behind whichever tab is
          // pressed -- web has no equivalent effect, and the plain instant icon-color
          // swap (no ripple) is the preferred look on native too.
          tabBarButton: (props) => <PlatformPressable {...props} pressColor="transparent" />,
        })}
      >
        <Tabs.Screen
          name="circles"
          options={{ title: t("tabs.circles"), ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }}
        />
        <Tabs.Screen
          name="discover"
          options={{ title: t("tabs.discover"), ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }}
        />
        <Tabs.Screen
          name="events"
          options={{ title: t("tabs.events"), ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }}
        />
        <Tabs.Screen
          name="chat"
          options={{
            title: t("tabs.chat"),
            ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null),
            // Unread messages across every conversation, in the coral pill the chat
            // list uses; none when all are read.
            tabBarBadge: unread > 0 ? (unread > 99 ? "99+" : unread) : undefined,
            tabBarBadgeStyle: { backgroundColor: "#E5482B", color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{ title: t("tabs.settings"), ...(wide ? wideScene(WIDE_SETTINGS_SCENE_MAX_WIDTH, "start") : null) }}
        />
        {/* Connections is no longer a tab -- its buckets moved to Inbox (new matches,
            who likes you) and Discover (saved). Kept reachable via router.push with a
            ?tab= param (connections/index reads it). */}
        <Tabs.Screen
          name="connections"
          options={{ ...NO_TAB_BUTTON, ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }}
        />
        {/* Viewing someone else's profile from Circles/Connections/Chat -- kept in its
            own directory (see user/_layout.tsx) rather than alongside your own profile
            in settings/, so it doesn't push onto that tab's Stack: a route living inside
            another tab's folder stays on that tab's history even after you switch away,
            leaving THEIR profile showing the next time you opened that tab. NO_TAB_BUTTON
            keeps it reachable via router.push without a tab bar button of its own. */}
        <Tabs.Screen
          name="user"
          options={{ ...NO_TAB_BUTTON, ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }}
        />
        {/* Your own profile, opened from the header avatar on any tab or from
            Settings -- hidden for the same reason as "user" above. */}
        <Tabs.Screen
          name="me"
          options={{ ...NO_TAB_BUTTON, ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }}
        />
        {/* Plus (paywall / waitlist), opened from Settings and from Connections'
            Likes you -- hidden for the same reason. Laid out like a settings page. */}
        <Tabs.Screen
          name="plus"
          options={{ ...NO_TAB_BUTTON, ...(wide ? wideScene(WIDE_SETTINGS_SCENE_MAX_WIDTH, "start") : null) }}
        />
        {/* Report (and block), opened from a profile on any tab and from the Safety
            Center -- hidden for the same reason. */}
        <Tabs.Screen name="report" options={{ ...NO_TAB_BUTTON, ...(wide ? wideScene(WIDE_GRID_SCENE_MAX_WIDTH, "start") : null) }} />
      </Tabs>
      {/* Desktop: the website's footer, under the sidebar and the screen beside it. */}
      {wide ? <SiteFooter signedIn /> : null}
      {/* A conversation shows its own, under its header (chat/[matchId].tsx). */}
      {inConversation ? null : <OfflineBanner />}
      <SearchOverlay visible={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
