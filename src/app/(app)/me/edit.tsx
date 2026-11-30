import { useMemo, useRef } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import { Text } from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useForm, useWatch, useController, Controller, type FieldErrors, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";

import { useSession } from "@/hooks/useSession";
import { useMyProfile } from "@/hooks/useProfile";
import {
  useMyConnectionTypes,
  useMyProfileSensitive,
  useMyQuestionnaireResponses,
  useSaveProfileEdit,
} from "@/hooks/useOnboarding";
import { buildProfileEditSchema, type ProfileEditValues } from "@/schemas/questionnaire/profileEdit";
import { CONNECTION_TYPES } from "@/constants/connectionTypes";
import { LANGUAGES, LANGUAGE_OTHER } from "@/constants/languages";
import { TRAVEL_FREQUENCIES, TRAVEL_STYLES } from "@/constants/interests";
import { InterestsPicker } from "@/components/InterestsPicker";
import { MeetingFields } from "@/components/MeetingFields";
import { ORIGIN_COUNTRIES, ORIGIN_MAX_SELECTIONS, ORIGIN_OTHER } from "@/constants/origins";
import { canonicalCountry } from "@/constants/countries";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { ChipGroup } from "@/components/ChipGroup";
import { SingleSelectChips } from "@/components/SingleSelectChips";
import { SegmentedToggle } from "@/components/SegmentedToggle";
import { BranchingQuestionsFields } from "@/components/BranchingQuestionsFields";
import { FormScrollView, type FormScrollViewRef } from "@/components/FormScrollView";
import { LocationFields } from "@/components/LocationFields";
import { useWideLayout } from "@/hooks/useWideLayout";
import { containsEmail, containsPhoneNumber } from "@/lib/contactInfo";
import { useProfilePhotos } from "@/hooks/useGallery";
import { OwnPhotos } from "@/components/OwnPhotos";
import { TAG_TONES } from "@/constants/tagTones";
import { goUp } from "@/lib/goUp";
import { CARD_SHADOW } from "@/theme/surfaces";
import { FormSkeleton } from "@/components/Skeleton";

const resolver: Resolver<ProfileEditValues> = (values, context, options) =>
  zodResolver(buildProfileEditSchema(values.connectionTypes ?? []))(values, context, options);

// The white cards the fields are grouped into, so a failed Save can outline the cards
// with something missing and scroll to the first one -- the field's own error text is
// often a long way above the Save button.
type Section = "about" | "lookingFor" | "location" | "languages" | "meeting" | "travel" | "background";

const SECTION_OF_FIELD: Partial<Record<string, Section>> = {
  displayName: "about",
  bio: "about",
  occupation: "about",
  connectionTypes: "lookingFor",
  country: "location",
  city: "location",
  state: "location",
  languages: "languages",
  interests: "languages",
  hobbies: "languages",
  meetingFormat: "meeting",
  availability: "meeting",
  travelFrequency: "travel",
  travelStyle: "travel",
  usResidency: "background",
  usCitizenship: "background",
  europeanCitizenship: "background",
  originCountries: "background",
  consentOriginCountries: "background",
};

// Anything else is an answer for a connection type (BranchingQuestionsFields), which
// sits under "Looking for".
function sectionsWithErrors(errors: FieldErrors<ProfileEditValues>): Set<Section> {
  return new Set(
    Object.keys(errors)
      .filter((field) => field !== "root")
      .map((field) => SECTION_OF_FIELD[field] ?? "lookingFor"),
  );
}

export default function ProfileEdit() {
  const { t } = useTranslation();
  const wide = useWideLayout();
  const CONNECTION_TYPE_OPTIONS = CONNECTION_TYPES.map((value) => ({
    value,
    label: t(`constants.connectionTypes.${value}`),
  }));
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: profile, isLoading: profileLoading } = useMyProfile(userId);
  const { data: connectionTypes, isLoading: connectionTypesLoading } = useMyConnectionTypes(userId);
  const { data: questionnaire, isLoading: questionnaireLoading } = useMyQuestionnaireResponses(userId);
  const { data: sensitive, isLoading: sensitiveLoading } = useMyProfileSensitive(userId);
  const saveProfileEdit = useSaveProfileEdit(userId);
  const { data: photos } = useProfilePhotos(userId);

  const isLoading = profileLoading || connectionTypesLoading || questionnaireLoading || sensitiveLoading;

  const values = useMemo<ProfileEditValues | undefined>(() => {
    if (!profile) return undefined;
    const core = (questionnaire?.core ?? {}) as Record<string, unknown>;
    const answers = (questionnaire?.answers ?? {}) as Record<string, unknown>;
    const originCountries = sensitive?.origin_countries ?? [];
    return {
      displayName: profile.display_name ?? "",
      connectionTypes: connectionTypes ?? [],
      city: profile.realCity ?? "",
      state: profile.realState ?? "",
      country: canonicalCountry(profile.country),
      birthdate: profile.birthdate ?? "",
      bio: profile.bio ?? "",
      languages: profile.languages ?? [],
      interests: profile.interests ?? [],
      hobbies: profile.hobbies ?? [],
      occupation: profile.occupation ?? "",
      meetingFormat: (profile.meeting_format ?? undefined) as ProfileEditValues["meetingFormat"],
      availability: (profile.availability ?? []) as ProfileEditValues["availability"],
      usResidency: profile.us_residency ?? false,
      usCitizenship: profile.us_citizenship ?? false,
      europeanCitizenship: profile.european_citizenship ?? false,
      originCountries,
      consentOriginCountries: originCountries.length > 0 ? true : undefined,
      travelFrequency: (profile.travel_frequency ?? core.travelFrequency) as ProfileEditValues["travelFrequency"],
      travelStyle: profile.travel_style ?? [],
      ...answers,
    } as ProfileEditValues;
  }, [profile, connectionTypes, questionnaire, sensitive]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileEditValues>({ resolver, values });

  const watchedConnectionTypes = useWatch({ control, name: "connectionTypes" }) ?? [];
  const bioValue = useWatch({ control, name: "bio" });
  const country = useController({ control, name: "country" });
  const city = useController({ control, name: "city" });
  const state = useController({ control, name: "state" });

  const onSubmit = (formValues: ProfileEditValues) => {
    saveProfileEdit.mutate(formValues, { onSuccess: () => goUp("/(app)/me") });
  };

  const scrollRef = useRef<FormScrollViewRef>(null);
  // Each card's y within its parent; on desktop the cards sit in two columns, so add
  // the columns' own y.
  const sectionY = useRef<Partial<Record<Section, number>>>({});
  const columnsY = useRef(0);
  const trackSection = (section: Section, event: LayoutChangeEvent) => {
    sectionY.current[section] = event.nativeEvent.layout.y;
  };

  const onInvalid = (invalid: FieldErrors<ProfileEditValues>) => {
    const ys = [...sectionsWithErrors(invalid)]
      .map((section) => sectionY.current[section])
      .filter((y): y is number => y !== undefined);
    if (ys.length === 0) return;
    const top = Math.min(...ys) + (wide ? columnsY.current : 0);
    scrollRef.current?.scrollTo({ y: Math.max(0, top - 16), animated: true });
  };

  // Filled in only after a Save attempt, then kept up to date as answers change, so
  // the outlines go as each card is completed.
  const missing = sectionsWithErrors(errors);
  // The border is always there (transparent when fine) so outlining doesn't shift the layout.
  const cardClass = (base: string, section: Section) =>
    `${base} border-2 ${missing.has(section) ? "border-accent-500 dark:border-accent-400" : "border-transparent"}`;

  // Loading: the heading, and placeholder cards where the form will be.
  if (isLoading || !values) {
    return (
      <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950">
        <View className={wide ? "flex-1 gap-6 px-20 pt-9" : "flex-1 gap-4 px-4 pt-4"}>
          <View className={wide ? "flex-row items-center gap-4" : "gap-2"}>
            <Pressable
              accessibilityLabel={t("common.back")}
              hitSlop={8}
              onPress={() => goUp("/(app)/me")}
              className={`h-10 w-10 items-center justify-center rounded-full ${wide ? "" : "-ml-2"}`}
            >
              <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
            </Pressable>
            <Text className={`font-display text-ink-900 dark:text-ink-50 ${wide ? "text-4xl" : "text-3xl"}`}>
              {t("fields.editProfileHeading")}
            </Text>
          </View>
          <FormSkeleton columns={wide ? [[3, 3, 2], [1, 3]] : undefined} />
        </View>
      </SafeAreaView>
    );
  }

  const nameField = (
    <>
      <Controller
        control={control}
        name="displayName"
        render={({ field }) => (
          <TextField
            label={t("fields.yourName")}
            value={field.value}
            onChangeText={field.onChange}
            error={errors.displayName?.message}
          />
        )}
      />
    </>
  );

  const bioField = (
    <>
      <Controller
        control={control}
        name="bio"
        render={({ field }) => (
          <TextField
            label={t("fields.bio")}
            multiline
            numberOfLines={4}
            value={field.value}
            onChangeText={field.onChange}
            error={errors.bio?.message}
          />
        )}
      />
      {/* A reminder, not a block: contact details belong in chat, not on a public profile. */}
      {containsPhoneNumber(bioValue ?? "") || containsEmail(bioValue ?? "") ? (
        <Text className="-mt-2 text-xs text-ink-500 dark:text-ink-300">{t("fields.bioContactHint")}</Text>
      ) : null}
    </>
  );

  const lookingForField = (
    <>
      <Controller
        control={control}
        name="connectionTypes"
        render={({ field }) => (
          <ChipGroup
            label={t("fields.lookingFor")}
            options={CONNECTION_TYPE_OPTIONS}
            value={field.value ?? []}
            onChange={field.onChange}
            error={errors.connectionTypes?.message}
          />
        )}
      />
    </>
  );

  const locationField = (
    <>
      <LocationFields
        country={country.field.value}
        city={city.field.value}
        state={state.field.value}
        onCountryChange={country.field.onChange}
        onCityChange={city.field.onChange}
        onStateChange={state.field.onChange}
        errors={{ country: errors.country?.message, city: errors.city?.message, state: errors.state?.message }}
      />
    </>
  );

  // Your profile picture and the same gallery as on your profile. Both save each
  // change as it's made, not with the form's Save changes.
  const photosField = userId ? (
    <OwnPhotos userId={userId} avatarUrl={profile?.avatar_url} name={profile?.display_name} photos={photos} />
  ) : null;

  const occupationField = (
    <>
      <Controller
        control={control}
        name="occupation"
        render={({ field }) => (
          <TextField
            label={t("fields.occupation")}
            value={field.value}
            onChangeText={field.onChange}
            error={errors.occupation?.message}
          />
        )}
      />
    </>
  );

  const languagesField = (
    <>
      <Controller
        control={control}
        name="languages"
        render={({ field }) => (
          <ChipGroup
            label={t("fields.languagesYouSpeak")}
            options={LANGUAGES}
            value={field.value ?? []}
            onChange={field.onChange}
            otherOption={{ value: LANGUAGE_OTHER, placeholder: t("fields.typeLanguage") }}
            error={errors.languages?.message}
            namespace="languages"
            tone={TAG_TONES.languages}
          />
        )}
      />
    </>
  );

  const interestsField = (
    <>
      <Controller
        control={control}
        name="interests"
        render={({ field }) => (
          <InterestsPicker
            label={t("fields.interests")}
            value={field.value ?? []}
            onChange={field.onChange}
            error={errors.interests ? t("fields.interestsMin") : undefined}
            tone={TAG_TONES.interests}
          />
        )}
      />
    </>
  );

  const meetingField = <MeetingFields control={control} errors={errors} tone={TAG_TONES.interests} />;

  const usResidencyField = (
    <>
      <Controller
        control={control}
        name="usResidency"
        render={({ field }) => (
          <SegmentedToggle label={t("fields.usResident")} value={!!field.value} onChange={field.onChange} />
        )}
      />
    </>
  );

  const usCitizenshipField = (
    <>
      <Controller
        control={control}
        name="usCitizenship"
        render={({ field }) => (
          <SegmentedToggle label={t("fields.usCitizen")} value={!!field.value} onChange={field.onChange} />
        )}
      />
    </>
  );

  const europeanCitizenshipField = (
    <>
      <Controller
        control={control}
        name="europeanCitizenship"
        render={({ field }) => (
          <SegmentedToggle label={t("fields.europeanCitizen")} value={!!field.value} onChange={field.onChange} />
        )}
      />
    </>
  );

  const originCountriesField = (
    <>
      <Controller
        control={control}
        name="originCountries"
        render={({ field }) => (
          <ChipGroup
            label={t("fields.originCountries")}
            options={ORIGIN_COUNTRIES}
            value={field.value ?? []}
            onChange={field.onChange}
            max={ORIGIN_MAX_SELECTIONS}
            otherOption={{ value: ORIGIN_OTHER, placeholder: t("fields.typeCountry") }}
            error={errors.originCountries?.message}
            namespace="originCountries"
            tone={TAG_TONES.originCountries}
          />
        )}
      />
    </>
  );

  const consentField = (
    <>
      <Controller
        control={control}
        name="consentOriginCountries"
        render={({ field }) => (
          <Pressable
            className="flex-row items-start gap-2"
            onPress={() => field.onChange(field.value === true ? undefined : true)}
          >
            <Ionicons name={field.value === true ? "checkbox" : "square-outline"} size={22} color="#463BEF" />
            <Text className="flex-1 text-sm text-ink-700 dark:text-ink-200">{t("fields.consentOriginCountries")}</Text>
          </Pressable>
        )}
      />
    </>
  );

  const consentErrorField = (
    <>
      {errors.consentOriginCountries?.message ? (
        <Text className="-mt-2 text-xs text-accent-600">{errors.consentOriginCountries.message}</Text>
      ) : null}
    </>
  );

  const travelFrequencyField = (
    <>
      <Controller
        control={control}
        name="travelFrequency"
        render={({ field }) => (
          <SingleSelectChips
            label={t("fields.travelFrequency")}
            options={TRAVEL_FREQUENCIES.map((f) => ({
              value: f.value,
              label: t(`constants.travelFrequencies.${f.value}`),
            }))}
            value={field.value}
            onChange={field.onChange}
            error={errors.travelFrequency?.message}
          />
        )}
      />
    </>
  );

  const travelStyleField = (
    <>
      <Controller
        control={control}
        name="travelStyle"
        render={({ field }) => (
          <ChipGroup
            label={t("fields.travelStyle")}
            options={TRAVEL_STYLES}
            value={field.value ?? []}
            onChange={field.onChange}
            namespace="travelStyles"
            tone={TAG_TONES.travelStyles}
          />
        )}
      />
    </>
  );

  const branchingField = (
    <>
      <BranchingQuestionsFields control={control} errors={errors} connectionTypes={watchedConnectionTypes} />
    </>
  );

  const saveButton = (
    <Button
      label={saveProfileEdit.isPending ? t("common.saving") : t("common.saveChanges")}
      disabled={saveProfileEdit.isPending}
      onPress={() => handleSubmit(onSubmit, onInvalid)()}
    />
  );

  const missingNotice =
    missing.size > 0 ? (
      <View className="flex-row items-start gap-2">
        <Ionicons name="alert-circle" size={18} className="text-accent-600 dark:text-accent-400" />
        <Text className="flex-1 text-sm text-accent-600 dark:text-accent-400">{t("fields.missingAnswers")}</Text>
      </View>
    ) : null;

  const phoneCard = "gap-4 rounded-[22px] bg-white p-5 dark:bg-ink-800";

  // Desktop web: a title row with Save, and the fields grouped into white cards in
  // two columns, against the sidebar like the other screens.
  if (wide) {
    const card = "gap-4 rounded-[22px] bg-white p-6 dark:bg-ink-800";
    return (
      <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950">
        <FormScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName="gap-6 px-20 pb-12 pt-9"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center gap-4">
            <Pressable
              accessibilityLabel={t("common.back")}
              hitSlop={8}
              onPress={() => goUp("/(app)/me")}
              className="h-10 w-10 items-center justify-center rounded-full web:hover:bg-white dark:web:hover:bg-ink-800"
            >
              <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
            </Pressable>
            <Text className="flex-1 font-display text-4xl text-ink-900 dark:text-ink-50">
              {t("fields.editProfileHeading")}
            </Text>
            <View className="w-48">{saveButton}</View>
          </View>
          {missingNotice}

          <View
            className="flex-row items-start gap-6"
            onLayout={(event) => {
              columnsY.current = event.nativeEvent.layout.y;
            }}
          >
            <View className="flex-1 gap-4">
              <View className={cardClass(card, "about")} style={CARD_SHADOW} onLayout={(event) => trackSection("about", event)}>
                {nameField}
                {bioField}
                {occupationField}
              </View>
              <View className={cardClass(card, "location")} style={CARD_SHADOW} onLayout={(event) => trackSection("location", event)}>
                {locationField}
              </View>
              <View className={cardClass(card, "lookingFor")} style={CARD_SHADOW} onLayout={(event) => trackSection("lookingFor", event)}>
                {lookingForField}
                {branchingField}
              </View>
            </View>
            <View className="flex-1 gap-4">
              <View className={card} style={CARD_SHADOW}>{photosField}</View>
              <View className={cardClass(card, "languages")} style={CARD_SHADOW} onLayout={(event) => trackSection("languages", event)}>
                {languagesField}
                {interestsField}
              </View>
              <View className={cardClass(card, "meeting")} style={CARD_SHADOW} onLayout={(event) => trackSection("meeting", event)}>
                {meetingField}
              </View>
              <View className={cardClass(card, "travel")} style={CARD_SHADOW} onLayout={(event) => trackSection("travel", event)}>
                {travelFrequencyField}
                {travelStyleField}
              </View>
              <View className={cardClass(card, "background")} style={CARD_SHADOW} onLayout={(event) => trackSection("background", event)}>
                {usResidencyField}
                {usCitizenshipField}
                {europeanCitizenshipField}
                {originCountriesField}
                {consentField}
                {consentErrorField}
              </View>
            </View>
          </View>
        </FormScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-primary-50 dark:bg-ink-950">
      {/* The desktop layout's cards, stacked in one column. */}
      <FormScrollView ref={scrollRef} className="flex-1 px-4 pt-4" contentContainerClassName="gap-4 pb-10">
        <View className="gap-2">
          <Pressable
            accessibilityLabel={t("common.back")}
            hitSlop={8}
            onPress={() => goUp("/(app)/me")}
            className="-ml-2 h-10 w-10 items-center justify-center rounded-full"
          >
            <Ionicons name="chevron-back" size={24} className="text-ink-900 dark:text-ink-50" />
          </Pressable>
          <Text className="font-display text-3xl text-ink-900 dark:text-ink-50">{t("fields.editProfileHeading")}</Text>
        </View>

        <View className={cardClass(phoneCard, "about")} style={CARD_SHADOW} onLayout={(event) => trackSection("about", event)}>
          {nameField}
          {bioField}
          {occupationField}
        </View>
        <View className={phoneCard} style={CARD_SHADOW}>{photosField}</View>
        <View className={cardClass(phoneCard, "lookingFor")} style={CARD_SHADOW} onLayout={(event) => trackSection("lookingFor", event)}>
          {lookingForField}
          {branchingField}
        </View>
        <View className={cardClass(phoneCard, "location")} style={CARD_SHADOW} onLayout={(event) => trackSection("location", event)}>
          {locationField}
        </View>
        <View className={cardClass(phoneCard, "languages")} style={CARD_SHADOW} onLayout={(event) => trackSection("languages", event)}>
          {languagesField}
          {interestsField}
        </View>
        <View className={cardClass(phoneCard, "meeting")} style={CARD_SHADOW} onLayout={(event) => trackSection("meeting", event)}>
          {meetingField}
        </View>
        <View className={cardClass(phoneCard, "travel")} style={CARD_SHADOW} onLayout={(event) => trackSection("travel", event)}>
          {travelFrequencyField}
          {travelStyleField}
        </View>
        <View className={cardClass(phoneCard, "background")} style={CARD_SHADOW} onLayout={(event) => trackSection("background", event)}>
          {usResidencyField}
          {usCitizenshipField}
          {europeanCitizenshipField}
          {originCountriesField}
          {consentField}
          {consentErrorField}
        </View>
        <View className="mt-2 gap-3">
          {missingNotice}
          {saveButton}
        </View>
      </FormScrollView>
    </SafeAreaView>
  );
}
