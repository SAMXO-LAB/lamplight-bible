import type { MetadataRoute } from "next";
import { APP_BG } from "@/lib/theme-colors";

export const dynamic = "force-static"; // The phone app's build has no server.

/** Lets Bible Comet be installed as an app (home screen, desktop, and the Play Store wrapper). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Bible Comet",
    short_name: "Bible Comet",
    description: "A peaceful, beautifully designed Bible: read all 66 books, explore illustrated chapters and stories, and keep your own highlights, notes and reading journey.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: APP_BG,
    theme_color: APP_BG,
    lang: "en",
    dir: "ltr",
    categories: ["books", "education", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      { src: "/screenshots/phone-home.webp", sizes: "540x960", type: "image/webp", form_factor: "narrow", label: "Walk through the Bible, one picture at a time" },
      { src: "/screenshots/phone-reader.webp", sizes: "540x960", type: "image/webp", form_factor: "narrow", label: "Every chapter as an animated picture story" },
      { src: "/screenshots/phone-verses.webp", sizes: "540x960", type: "image/webp", form_factor: "narrow", label: "A calm reader with red letters" },
      { src: "/screenshots/phone-story.webp", sizes: "540x960", type: "image/webp", form_factor: "narrow", label: "Bible stories told in scenes" },
      { src: "/screenshots/wide-home.webp", sizes: "1280x720", type: "image/webp", form_factor: "wide", label: "Bible Comet on the desktop" },
      { src: "/screenshots/wide-reader.webp", sizes: "1280x720", type: "image/webp", form_factor: "wide", label: "Reading John 3" },
    ],
    shortcuts: [
      { name: "Read the Bible", short_name: "Read", url: "/bible", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Daily reading", short_name: "Daily", url: "/daily", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Bible stories", short_name: "Stories", url: "/stories", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Search", short_name: "Search", url: "/search", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
