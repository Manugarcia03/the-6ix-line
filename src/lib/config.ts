// Change the app name in one place.
export const APP_NAME = "The 6ix Line";
export const APP_TAGLINE = "Every photo from the ride, one line.";
export const EVENT_NAME = "Hack the 6ix 2026";

export const SOCIAL_RATIOS = [
  { id: "1:1", w: 1, h: 1, label: "Square", hint: "Instagram post" },
  { id: "4:5", w: 4, h: 5, label: "Portrait", hint: "Instagram feed" },
  { id: "9:16", w: 9, h: 16, label: "Story", hint: "Stories, Reels, TikTok" },
  { id: "16:9", w: 16, h: 9, label: "Wide", hint: "LinkedIn, X, YouTube" },
] as const;
export type RatioId = (typeof SOCIAL_RATIOS)[number]["id"] | "original";
export const HIDDEN_PHOTO_ID = "b91b3a41-15bb-47bf-892c-c58ddfe3cb96"; // leftover TEST photo, hidden in code (no SQL delete)
