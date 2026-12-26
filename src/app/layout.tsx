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
import { SiteTour } from "@/components/tour/SiteTour";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { AnimationGovernor } from "@/components/ui/AnimationGovernor";
import { Snowfall } from "@/components/ui/Snowfall";
import { TranslationNotice } from "@/components/layout/TranslationNotice";
import { getScripture } from "@/lib/scripture";
import { SITE_URL } from "@/lib/site";
import { APP_BG, DARK_THEMES, THEME_BG } from "@/lib/theme-colors";
import { PwaSupport } from "@/components/pwa/PwaSupport";
import { APP_START } from "@/components/app/start";
import { AppShell } from "@/components/app/AppShell";
import { IN_APP } from "@/lib/app/env";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Bible Comet · Experience every chapter of the Bible", template: "%s · Bible Comet" },
  description: "A peaceful, beautifully designed Bible: read all 66 books, explore illustrated chapters and stories, and keep your own highlights, notes and reading journey.",
  openGraph: { type: "website", siteName: "Bible Comet", locale: "en" },
  twitter: { card: "summary_large_image" },
  applicationName: "Bible Comet",
  // Fixed addresses in /public, without a changing ?hash: Google Search asks for a favicon URL
  // that stays the same, and lists the 192px one first because it wants more than 48px.
  icons: {
    icon: [
      { url: "/icon.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
    ],
    apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  },
  // iPhone and iPad "Add to Home Screen": open full screen with the Bible Comet name.
  appleWebApp: { capable: true, title: "Bible Comet", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  // Google Search Console ownership check (needed for Google sign-in branding verification).
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {}),
};

export const viewport: Viewport = {
  themeColor: APP_BG,
  viewportFit: "cover",
};

const firstPaintCss = Object.entries(THEME_BG)
  .map(([id, bg]) => `:where(html[data-theme="${id}"]){background-color:${bg}}`)
  .join("");

// Applies the saved theme before first paint to avoid a flash of the default theme.
const themeInit = `try{var d=document.documentElement,B=${JSON.stringify(THEME_BG)},D=${JSON.stringify(DARK_THEMES)},s=JSON.parse(localStorage.getItem("lamplight:library:v1")||"null");if(s&&s.theme&&s.prefsUpdatedAt&&B[s.theme]){d.dataset.theme=s.theme;var t=document.querySelector('meta[name="theme-color"]');if(t)t.content=B[s.theme];if(D.indexOf(s.theme)<0){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content="light"}}if(s&&s.reader)document.documentElement.dataset.hl=s.reader.highlightStyle;if(localStorage.getItem("bg:notice-off"))document.documentElement.setAttribute("data-notice-off","")}catch(e){}try{if(sessionStorage.getItem("bg:intro")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="done"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const scripture = getScripture().info;
  return (
    <html lang="en" data-theme="midnight" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark" />
        {IN_APP && <script dangerouslySetInnerHTML={{ __html: APP_START }} />}
        <style dangerouslySetInnerHTML={{ __html: firstPaintCss }} />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a>
        <SiteIntro />
        <AppProviders>
          <ScrollProgress />
          <AnimationGovernor />
          <Snowfall />
          {!IN_APP && <TranslationNotice />}
          <SiteTour />
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter copyright={scripture.copyright} />
          <MobileNav />
          {IN_APP ? <AppShell /> : <PwaSupport />}
        </AppProviders>
      </body>
    </html>
  );
}
