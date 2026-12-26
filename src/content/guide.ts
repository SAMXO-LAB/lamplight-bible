import { IN_APP } from "@/lib/app/env";

/**
 * Every feature of the site in plain words. The guided tour (components/tour/SiteTour.tsx) walks
 * through the ones with a `tour`, in this order, and /help lists them all.
 */
export interface Feature {
  id: string;
  group: "Find your way" | "In a chapter" | "Keep and share" | "More to explore";
  title: string;
  text: string;
  /** Where it is used; the help page links there. */
  href?: string;
  tour?: {
    /** "any": it is in the menus of every page. "chapter": the tour opens a chapter to show it. */
    on: "any" | "chapter";
    /** What to point at: the first of these that is visible on this screen. */
    target: string;
    /** Said in the tour instead of `text`, where pointing at it says half of it already. */
    say?: string;
    /** The tour taps a verse first, so that its menu is open. */
    tapVerse?: boolean;
  };
}

/** The chapter the tour opens when the visitor is not in one already. */
export const TOUR_CHAPTER = "/bible/john/3";

const menu = (href: string) => `header nav a[href="${href}"], nav[aria-label="Mobile"] a[href="${href}"]`;

export const FEATURES: Feature[] = [
  // ── Find your way ──
  {
    id: "read", group: "Find your way", title: "Read the Bible", href: "/bible",
    text: "All 66 books are here, free. Pick a book, then a chapter.",
    tour: { on: "any", target: menu("/bible") },
  },
  {
    id: "stories", group: "Find your way", title: "Bible stories", href: "/stories",
    text: "The great stories, such as Creation and the Red Sea, told in pictures.",
    tour: { on: "any", target: menu("/stories") },
  },
  {
    id: "explore", group: "Find your way", title: "Explore", href: "/explore",
    text: "People, places, maps, a timeline and a dictionary, with reading plans and a chapter for today.",
    tour: { on: "any", target: menu("/explore") },
  },
  {
    id: "search", group: "Find your way", title: "Search", href: "/search",
    text: "Type a word like “hope”, or a place like “John 3:16”, and go straight to it.",
    tour: { on: "any", target: 'header a[href="/search"]' },
  },
  {
    id: "themes", group: "Find your way", title: "Change the look",
    text: "The palette button at the top has twelve looks, dark and light. Tap one to try it.",
    tour: { on: "any", target: 'header button[aria-label="Choose a theme"]', say: "There are twelve looks to choose from, dark and light." },
  },
  {
    id: "library", group: "Find your way", title: "Your library", href: "/library",
    text: "Everything you highlight, bookmark, save or write is kept here.",
    tour: { on: "any", target: 'header a[href="/library"], nav[aria-label="Mobile"] a[href="/library"]' },
  },
  {
    id: "sign-in", group: "Find your way", title: "Sign in, if you like", href: "/profile",
    text: "You don’t need an account to read. With one, your library follows you to your other devices.",
    tour: { on: "any", target: 'header a[href="/auth/sign-in"], header a[href="/profile"]' },
  },

  // ── In a chapter ──
  {
    id: "film", group: "In a chapter", title: "Watch the chapter",
    text: "Every chapter has a film. Press play: a storyteller reads it aloud while the words turn into moving pictures. You can change its language and speed.",
    tour: { on: "chapter", target: "#chapter-film [role=region]" },
  },
  {
    id: "language", group: "In a chapter", title: "Read in your language",
    text: "Switch between three English translations, or open the language list and search about a thousand languages by name or country.",
    tour: { on: "chapter", target: "[data-tour=language]" },
  },
  {
    id: "verse", group: "In a chapter", title: "Tap any verse",
    text: "Tap a verse and a menu opens. From there you can highlight it in a colour, bookmark, copy or share it, turn it into a picture, or write a note.",
    tour: { on: "chapter", target: '[role=toolbar][aria-label^="Actions for"]', tapVerse: true, say: "This menu opens when you tap a verse. Highlight it, save it, copy or share it, make a picture of it, or write a note." },
  },
  {
    id: "bookmark", group: "In a chapter", title: "Bookmark the chapter",
    text: "The ribbon at the top of a chapter saves it, so you can find it again in your library.",
    tour: { on: "chapter", target: "[data-tour=bookmark]", say: "Saves this chapter, so you can find it again in your library." },
  },
  {
    id: "draw", group: "In a chapter", title: "Draw and paint",
    text: "With the brush you can underline, colour and write on the page, as you would in a paper Bible.",
    tour: { on: "chapter", target: "[data-tour=draw]" },
  },
  {
    id: "settings", group: "In a chapter", title: "Make the text comfortable",
    text: "The T button makes the letters bigger, changes the typeface and the spacing, or puts each verse on its own line.",
    tour: { on: "chapter", target: 'button[aria-label="Reading settings"]', say: "Make the letters bigger, change the typeface and the spacing, or put each verse on its own line." },
  },
  {
    id: "focus", group: "In a chapter", title: "Reading mode",
    text: "The two arrows hide everything but the words. Tap them again to come back.",
    tour: { on: "chapter", target: "[data-tour=focus]", say: "Hides everything but the words. Tap it again to come back." },
  },
  {
    id: "done", group: "In a chapter", title: "Mark it as read",
    text: "Tap this at the end of a chapter. Your profile shows how far you have come.",
    tour: { on: "chapter", target: "[data-tour=done]" },
  },
  {
    id: "guide", group: "In a chapter", title: "The chapter guide",
    text: "Below the chapter: what happens in it, who is in it, its key verses, and a thought to take with you.",
    tour: { on: "chapter", target: "[data-tour=guide]" },
  },

  // ── Keep and share ──
  { id: "verse-card", group: "Keep and share", title: "Verse cards", href: "/verse-card", text: "Turn a verse into a picture to send to friends. Choose the background, the shape and one of 13 languages, then download or share it." },
  { id: "collections", group: "Keep and share", title: "Collections", href: "/library", text: "Tap a verse, then Collect, to gather verses under a name of your own, such as “For hard days”." },
  IN_APP
    ? { id: "reminder", group: "Keep and share", title: "A verse every day", href: "/daily", text: "Turn on the daily verse reminder under Daily reading, choose a time, and a verse comes to you each day." }
    : { id: "install", group: "Keep and share", title: "Use it as an app", text: "Bible Comet can sit on your home screen like an app, and chapters you have opened can be read without internet. Look for “Install the app” at the bottom of the page." },

  // ── More to explore ──
  { id: "daily", group: "More to explore", title: "Daily reading", href: "/daily", text: "One chapter for today, with its picture and a short overview." },
  { id: "plans", group: "More to explore", title: "Reading plans", href: "/plans", text: "Read a little every day: from seven days to the whole Bible in a year." },
  { id: "timeline", group: "More to explore", title: "Timeline", href: "/explore/timeline", text: "The whole story in order, from Creation to the New Jerusalem." },
  { id: "characters", group: "More to explore", title: "Characters", href: "/explore/characters", text: "Who the people are, what they did, and where to read about them." },
  { id: "maps", group: "More to explore", title: "Maps", href: "/explore/maps", text: "See where it happened, and follow the journeys." },
  { id: "dictionary", group: "More to explore", title: "Dictionary", href: "/explore/dictionary", text: "Hard words and old names, explained simply." },
];

export const TOUR_STEPS = FEATURES.filter((f): f is Feature & { tour: NonNullable<Feature["tour"]> } => Boolean(f.tour));
