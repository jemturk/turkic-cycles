// Halka's store pages, for the website's download buttons (StoreBadges) and the
// in-app update prompt (AppUpdates).
export const APP_STORE_ID = "6828226383";
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.turek.app";

// Whether each store's page is public yet. The App Store one turns true once Apple
// approves the first version; until then its badge stays hidden.
export const APP_STORE_LIVE = false;
export const PLAY_STORE_LIVE = true;
