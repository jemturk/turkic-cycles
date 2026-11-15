import type { Ionicons } from "@expo/vector-icons";

// Halka's social accounts, shown as icons in the website footer (SiteFooter). An
// account with no url yet still shows its icon, dimmed further and not clickable --
// fill in the url once the account exists.
export const SOCIAL_LINKS: { name: string; icon: keyof typeof Ionicons.glyphMap; url: string | null }[] = [
  { name: "Instagram", icon: "logo-instagram", url: null },
  { name: "TikTok", icon: "logo-tiktok", url: null },
  { name: "Facebook", icon: "logo-facebook", url: null },
  { name: "LinkedIn", icon: "logo-linkedin", url: null },
];
