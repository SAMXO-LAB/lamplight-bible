import { SiteIntro } from "@/components/layout/SiteIntro";
import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/crimson-pro";
import "@fontsource-variable/literata";
import "@fontsource-variable/lora";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/inter";
import "@fontsource/caveat/500.css";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { AnimationGovernor } from "@/components/ui/AnimationGovernor";
import { Snowfall } from "@/components/ui/Snowfall";
import { TranslationNotice } from "@/components/layout/TranslationNotice";
import { getScripture } from "@/lib/scripture";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Bible Gallery · Experience every chapter of the Bible", template: "%s · Bible Gallery" },
  description: "A peaceful, beautifully designed Bible: read all 66 books, explore illustrated chapters and stories, and keep your own highlights, notes and reading journey.",
  openGraph: { type: "website", siteName: "Bible Gallery", locale: "en" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0c",
};

// Applies the saved theme before first paint to avoid a flash of the default theme.
const themeInit = `try{var s=JSON.parse(localStorage.getItem("lamplight:library:v1")||"null");if(s&&s.theme&&s.prefsUpdatedAt)document.documentElement.dataset.theme=s.theme;if(s&&s.reader)document.documentElement.dataset.hl=s.reader.highlightStyle;if(localStorage.getItem("bg:notice-off"))document.documentElement.setAttribute("data-notice-off","")}catch(e){}try{if(sessionStorage.getItem("bg:intro")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="done"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const scripture = getScripture().info;
  return (
    <html lang="en" data-theme="midnight" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a>
        <SiteIntro />
        <AppProviders>
          <ScrollProgress />
          <AnimationGovernor />
          <Snowfall />
          <TranslationNotice />
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter copyright={scripture.copyright} />
          <MobileNav />
        </AppProviders>
      </body>
    </html>
  );
}
