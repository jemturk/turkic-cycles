// The raised card: white on the cream page with 22px corners (rounded-[22px]) and this
// soft, warm shadow, so cards lift off the page rather than sitting flat on it. Used by
// the welcome slides and every top-level card in the app; chips, buttons, bubbles and
// cards inside cards stay flat. One boxShadow draws the same on iOS, Android and web
// (Android's elevation drew a darker band under the bottom edge instead).
// manrope-blue: cards sit flat on the Paper page, white with no more than a hairline lift.
export const CARD_SHADOW = { boxShadow: "0px 1px 2px rgba(32, 33, 38, 0.04)" } as const;

// A bar floating over content that scrolls beneath it (the chat message box, the
// Connections tab strip): a little stronger than a card, so it reads as above the list.
export const FLOATING_SHADOW = { boxShadow: "0px 2px 10px rgba(0, 0, 0, 0.16)" } as const;

// Photos fade in over this faint tint (fine on cream and on the dark page) instead of
// popping in once they've downloaded.
export const PHOTO_PLACEHOLDER = "rgba(127, 110, 100, 0.14)";
export const PHOTO_FADE_MS = 200;
