import type { ReactNode } from "react";
import Link from "next/link";
import { CONTACT_EMAIL, LEGAL_UPDATED } from "@/lib/site";

export function LegalPage({ kicker, title, intro, children }: { kicker: string; title: string; intro: string; children: ReactNode }) {
  return (
    <article className="legal mx-auto max-w-3xl px-5 pb-10 pt-12 app:px-4 app:pb-0 app:pt-1 md:pt-16">
      <p className="eyebrow app:hidden">{kicker}</p>
      <h1 className="app:hidden display mt-3 text-5xl text-ink md:text-6xl">{title}</h1>
      <p className="mt-4 text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
      <p className="mt-6 font-serif text-xl leading-relaxed text-ink/85">{intro}</p>
      <div className="mt-10 space-y-12">{children}</div>
      <nav aria-label="Legal" className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-sm text-muted">
        <Link href="/privacy" className="hover:text-ink">Privacy Policy</Link>
        <Link href="/terms" className="hover:text-ink">Terms of Use</Link>
        <Link href="/about" className="hover:text-ink">About &amp; licensing</Link>
      </nav>
    </article>
  );
}

export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="display text-3xl text-ink">{title}</h2>
      <div className="legal-body mt-5 space-y-4 font-serif text-lg leading-relaxed text-ink/85">{children}</div>
    </section>
  );
}

export function ContactLine() {
  return CONTACT_EMAIL ? (
    <p>
      Write to <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4 hover:text-ink">{CONTACT_EMAIL}</a>. We aim to reply within 30 days.
    </p>
  ) : (
    <p>Contact Sam, the developer of Bible Comet. We aim to reply within 30 days.</p>
  );
}
