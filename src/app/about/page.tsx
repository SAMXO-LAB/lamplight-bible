import type { Metadata } from "next";
import Link from "next/link";
import { getScripture, nkjvConfigured } from "@/lib/scripture";
import { coverageStats } from "@/lib/chapters";
import { storyCoverage } from "@/content/storyboards";

export const metadata: Metadata = {
  title: "About & licensing",
  description: "How Bible Gallery sources Scripture, what is complete, and what is still being made.",
};

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line py-4">
      <dt className="text-ink">{label}</dt>
      <dd className="text-right"><span className="font-display text-2xl text-ink">{value}</span>{note && <span className="block text-xs text-muted">{note}</span>}</dd>
    </div>
  );
}

export default function AboutPage() {
  const info = getScripture().info;
  const nkjv = nkjvConfigured();
  const s = coverageStats();
  const stories = storyCoverage();
  const pct = (n: number) => `${((n / s.total) * 100).toFixed(1)}%`;

  return (
    <article className="mx-auto max-w-3xl px-5 pb-10 pt-12 md:pt-16">
      <p className="eyebrow">About Bible Gallery</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-6xl">Not just reading the Bible. Experiencing every chapter.</h1>
      <p className="mt-6 font-serif text-xl leading-relaxed text-ink/85">
        Bible Gallery is a quiet, beautiful place to read Scripture: a careful reader, a guide to every chapter, and room to highlight, note and remember.
        This page says plainly where the words come from and what is still unfinished.
      </p>

      <section id="licensing" className="mt-16 scroll-mt-28">
        <h2 className="display text-3xl text-ink">Scripture text and licensing</h2>
        <div className="mt-5 space-y-4 font-serif text-lg leading-relaxed text-ink/85">
          <p>
            Bible Gallery never generates, paraphrases or rewrites Bible verses. Every verse on the site is fetched, word for word, from a scripture source,
            and the translation in use is named wherever text appears.
          </p>
          <p>
            The New King James Version (NKJV) is copyrighted by Thomas Nelson. It is not in the public domain, so it can only be shown here through a licensed source,
            such as an approved API.Bible key for the NKJV.
          </p>
          <div className="rounded-2xl border border-line bg-surface/60 p-5 font-sans text-base">
            <p className="eyebrow">Current status</p>
            {nkjv ? (
              <p className="mt-2 text-ink">The licensed NKJV is connected. {info.copyright}</p>
            ) : (
              <p className="mt-2 text-ink">
                NKJV text is not yet available. Scripture is currently shown in the <strong>{info.name} ({info.abbreviation})</strong>
                {info.publicDomain ? ", which is in the public domain" : ""}. {info.copyright}
              </p>
            )}
          </div>
          <p>
            When the NKJV license is in place, the whole site switches to it automatically, including the reader, search, daily verses and verse cards,
            and the required copyright notice is shown on every chapter.
          </p>
        </div>
      </section>

      <section id="audio" className="mt-16 scroll-mt-28">
        <h2 className="display text-3xl text-ink">Audio</h2>
        <p className="mt-5 font-serif text-lg leading-relaxed text-ink/85">
          Audio Bible recordings are copyrighted separately from the text. Bible Gallery does not play audio yet, because no licensed NKJV audio source is connected.
          Rather than offer a button that does nothing, the listen feature will appear once an authorised recording is available.
        </p>
      </section>

      <section id="progress" className="mt-16 scroll-mt-28">
        <h2 className="display text-3xl text-ink">What is finished, and what is not</h2>
        <p className="mt-5 font-serif text-lg leading-relaxed text-ink/85">
          Every one of the {s.total.toLocaleString()} chapters can be read, and every chapter has an animated picture story drawn in code.
          The written chapter guides and the commissioned fine-art illustrations are being made by hand, a few at a time.
          These numbers are counted live from the content library.
        </p>
        <dl className="mt-6">
          <Row label="Chapters readable" value={s.total.toLocaleString()} note="all 66 books" />
          <Row label="Animated picture stories" value={stories.chapters.toLocaleString()} note={`${stories.scenes.toLocaleString()} scenes · captions are summaries, not Scripture`} />
          <Row label="Chapter guides written" value={s.guides.toString()} note={`${pct(s.guides)} of chapters · drafts awaiting review`} />
          <Row label="Guides reviewed and published" value={s.guidesReviewed.toString()} />
          <Row label="Original illustrations approved" value={s.artApproved.toString()} note={`${s.artInProgress} in progress · ${s.artNeeded.toLocaleString()} still needed`} />
        </dl>
        <p className="mt-5 text-sm text-muted">
          Until a chapter’s illustration is commissioned, it shows an atmospheric generated landscape, labelled as such.
          See the <Link href="/illustrations" className="underline underline-offset-4 hover:text-ink">illustrations gallery</Link>.
        </p>
      </section>

      <section id="privacy" className="mt-16 scroll-mt-28">
        <h2 className="display text-3xl text-ink">Your data</h2>
        <p className="mt-5 font-serif text-lg leading-relaxed text-ink/85">
          You can read without an account. Highlights, notes, bookmarks, collections and reading progress are kept on your device.
          If you sign in, they are synced to your private account so they follow you across devices, and only you can read them.
        </p>
      </section>
    </article>
  );
}
