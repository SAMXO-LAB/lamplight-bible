import type { Metadata } from "next";
import bibles from "@/content/world-bibles.json";
import { FILM_LANGUAGES } from "@/components/film/languages";
import { ReadIn } from "./ReadIn";

// Urdu is both on the list and among the Indian languages
const languages = new Set(bibles.map((b) => b.iso)).size + FILM_LANGUAGES.length - 1;
const whole = new Set(bibles.filter((b) => b.b === "3ffffffffffffffff").map((b) => b.iso)).size + FILM_LANGUAGES.length - 1;

export const metadata: Metadata = {
  title: "The Bible in your language",
  description: `Read the Bible in ${languages.toLocaleString("en")} languages, free. ${whole} of them have the whole Bible.`,
};

export default function LanguagesPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:pt-16">
      <h1 className="app:hidden display text-5xl text-ink md:text-6xl">The Bible in your language</h1>
      <p className="app:hidden mt-5 font-serif text-xl leading-relaxed text-ink/85">
        {languages.toLocaleString("en")} languages, free to read. {whole} have the whole Bible; most of the others have the New Testament. Pick one to start reading.
      </p>
      <div className="mt-7 app:mt-0"><ReadIn /></div>
      <p className="mt-12 text-sm leading-relaxed text-muted">
        The texts are shared by their translators and publishers, most of them through <a href="https://ebible.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-ink">eBible.org</a>, under
        the licences named above. The words are shown as published; only the chapter and verse numbers follow the English Bible. Some languages are not here because their Bibles may not be shared freely.
      </p>
    </div>
  );
}
