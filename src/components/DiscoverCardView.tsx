import { View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { Text } from "@/components/Text";
import { Avatar } from "@/components/Avatar";
import { MatchSummary } from "@/components/MatchSummary";
import { calculateAge } from "@/lib/age";
import type { DiscoverCandidate } from "@/api/discover";
import { PHOTO_FADE_MS } from "@/theme/surfaces";

export type DiscoverCardPerson = Pick<
  DiscoverCandidate,
  | "displayName"
  | "avatarUrl"
  | "birthdate"
  | "city"
  | "state"
  | "occupation"
  | "originCountries"
  | "connectionTypes"
  | "coverPhotoUrl"
> &
  Partial<Pick<DiscoverCandidate, "match" | "country">>;

// The card's place line: "city, state" as far as the person shows them (the
// database blanks what Location shown hides), or their country when both are hidden.
export function cardLocation(person: Pick<DiscoverCardPerson, "city" | "state" | "country">): string {
  return [person.city, person.state].filter(Boolean).join(", ") || person.country || "";
}

// What a person's Discover card looks like -- the one place it's drawn, so the
// deck and the cover-photo preview (CoverPreviewModal) can never drift apart.
// Fills its container; the caller decides the size.
//
// manrope-blue (the Figma's People frame): the photo full-bleed, why you'd get on as
// Citron chips at the top, and at the foot, over a soft dark fade, the name and age
// large with a Citron tick when verified, then where and what they do, their roots and
// what they're open to. Without a cover: Cobalt with the profile picture in the middle.
export function DiscoverCardView({
  person,
  verificationStatus,
}: {
  person: DiscoverCardPerson;
  verificationStatus: string | null | undefined;
}) {
  const { t } = useTranslation();
  const cover = person.coverPhotoUrl;
  const details = [cardLocation(person), person.occupation].filter(Boolean).join(" · ");
  const lookingFor = person.connectionTypes.map((type) => t(`constants.connectionTypes.${type}`)).join(" · ");

  return (
    <View className="flex-1 justify-end overflow-hidden rounded-[24px] bg-primary-500">
      {cover ? (
        <Image
          source={{ uri: cover }}
          contentFit="cover"
          transition={PHOTO_FADE_MS}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View className="absolute inset-0 items-center justify-center">
          <Avatar uri={person.avatarUrl} name={person.displayName} size={120} fallbackClassName="bg-white/25" />
        </View>
      )}

      <View className="absolute left-4 right-4 top-4">
        <MatchSummary match={person.match} />
      </View>

      <LinearGradient
        colors={["rgba(18,18,22,0)", "rgba(18,18,22,0.72)"]}
        style={{ paddingHorizontal: 22, paddingBottom: 22, paddingTop: 70, gap: 6 }}
      >
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 font-display text-[30px] leading-[34px] text-white" numberOfLines={1}>
            {person.displayName}
            {person.birthdate ? `, ${calculateAge(person.birthdate)}` : ""}
          </Text>
          {verificationStatus === "verified" ? (
            <View className="h-7 w-7 items-center justify-center rounded-full bg-citron-300">
              <Ionicons name="checkmark" size={17} color="#202126" />
            </View>
          ) : null}
        </View>
        {details ? (
          <Text className="text-sm font-semibold text-white" numberOfLines={1}>
            {details}
          </Text>
        ) : null}
        {person.originCountries.length > 0 ? (
          <Text className="text-[13px] text-white/85" numberOfLines={1}>
            {person.originCountries.join(" · ")}
          </Text>
        ) : null}
        {lookingFor ? (
          <Text className="text-[13px] text-white/85" numberOfLines={1}>
            {t("design.openTo")}: {lookingFor}
          </Text>
        ) : null}
      </LinearGradient>
    </View>
  );
}
