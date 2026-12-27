import { registerPlugin } from "@capacitor/core";

const icon = registerPlugin<{ set(o: { theme: string }): Promise<void> }>("AppIcon");
let last = "";

/** Phone app: its icon takes the colours of the theme, once the person leaves the app (AppIconPlugin.java, mobile/icon/themes.json). */
export async function themeIcon(theme: string) {
  if (theme === last) return;
  last = theme;
  await icon.set({ theme }).catch((e) => console.warn("[icon]", e));
}
