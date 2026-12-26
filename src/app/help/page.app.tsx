import type { Metadata } from "next";

export const metadata: Metadata = { title: "How to use" };

const HOW: [string, string][] = [
  ["Read a chapter", "Open Bible, choose a book, then a chapter. Swipe left for the next chapter and right for the one before."],
  ["Jump to another chapter", "Tap the chapter’s name at the bottom. Books are on the left, chapters on the right."],
  ["Watch the film", "Tap Watch under the chapter’s title. A storyteller reads it aloud. The language button in the film changes the words and the voice."],
  ["Change the Bible or language", "Tap the language button at the top of a chapter. There are about a thousand languages."],
  ["Highlight, note or share", "Tap a verse. Tap more verses to choose them together."],
  ["Draw on the page", "Tap the brush at the top of a chapter."],
  ["Bookmark a chapter", "Tap the three dots at the top of a chapter."],
  ["Make the text bigger", "Tap Aa at the top of a chapter."],
  ["Change the colours", "Tap the palette on the home screen or at the top of a chapter. There are twelve themes."],
  ["Find what you saved", "Open You, then Saved."],
  ["A verse every day", "Open You and turn on Daily verse reminder."],
  ["Use it on your other devices", "Open You and sign in. You never need an account to read."],
  ["Read without internet", "The whole Bible in English is in the app. Other languages are kept on your phone after you open them once."],
];

export default function HelpPage() {
  return (
    <div className="app-page">
      <dl className="app-card mt-1 divide-y divide-line">
        {HOW.map(([title, text]) => (
          <div key={title} className="px-4 py-3.5">
            <dt className="font-medium text-ink">{title}</dt>
            <dd className="mt-0.5 text-[0.95rem] leading-relaxed text-muted">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
