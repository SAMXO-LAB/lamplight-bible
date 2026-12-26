import { Download } from "lucide-react";
import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";
import release from "../../../public/app/version.json";

/** Website only: the Android app, with its file to download. The version comes from the note the app itself reads. */
export function AndroidApp() {
  return (
    <Reveal className="grid items-center gap-x-16 gap-y-12 overflow-hidden rounded-[2rem] border border-line bg-surface px-6 pt-10 sm:px-10 md:grid-cols-[1.1fr_1fr] md:pt-0 lg:px-16">
      <div className="md:py-16">
        <h2 className="display text-4xl text-ink md:text-5xl">Bible Comet for Android</h2>
        <p className="mt-4 max-w-md font-serif text-lg leading-relaxed text-muted">The whole Bible in English and every chapter film on your phone, even without internet.</p>
        <div className="mt-8 flex items-center gap-6">
          <div>
            {/* a file, not a page: next/link would try to open it */}
            <a href="/app/android" className="inline-flex items-center gap-3 rounded-full bg-accent px-7 py-3.5 text-[0.95rem] font-semibold text-accent-ink transition hover:brightness-105">
              <Download className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden /> Download for Android
            </a>
            <p className="mt-4 text-sm text-muted">Free · version {release.name} · {release.size} · Android 8 or newer</p>
          </div>
          <figure className="hidden shrink-0 text-center lg:block">
            <Image src="/screenshots/app-qr.svg" alt="QR code that downloads the app" width={96} height={96} unoptimized className="rounded-xl" />
            <figcaption className="mt-2 text-xs text-muted">Scan with your phone</figcaption>
          </figure>
        </div>
        <p className="mt-6 max-w-md border-t border-line pt-5 text-sm leading-relaxed text-muted">When the download is done, open the file and tap Install. If your phone asks first, allow your browser to install apps.</p>
      </div>
      <div className="flex h-72 items-start justify-center gap-4 sm:h-80 md:h-full md:max-h-[30rem] md:pt-14">
        <Phone src="/screenshots/app-read.webp" alt="Genesis 1 in the app" />
        <Phone src="/screenshots/app-stories.webp" alt="Bible stories in the app" className="mt-10" />
      </div>
    </Reveal>
  );
}

function Phone({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`w-1/2 max-w-[13.5rem] shrink-0 overflow-hidden rounded-[1.75rem] border-[5px] border-[#1d1d20] bg-[#0b0b0c] shadow-[0_24px_60px_-24px_rgba(0,0,0,.6)] ${className}`}>
      <Image src={src} alt={alt} width={720} height={1480} sizes="216px" className="h-auto w-full" />
    </div>
  );
}
