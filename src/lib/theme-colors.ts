/** Page colour per theme. Used for the first paint, the browser/status bar colour, and the installed app. */
export const THEME_BG: Record<string, string> = {
  midnight: "#0b0b0c", christmas: "#0c3526", burgundy: "#2a0f14", celestial: "#0c1330",
  heavenly: "#f8f3ea", parchment: "#efe2c6", olive: "#e9ead9", ocean: "#e6ebef", rosewater: "#f7ede9", minimal: "#ffffff", vintage: "#e8dcc3",
};
export const DARK_THEMES = ["midnight", "christmas", "burgundy", "celestial"];
export const APP_BG = THEME_BG.midnight;
