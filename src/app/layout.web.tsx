import { AppProviders } from "@/components/providers/AppProviders";
import { Document, siteMetadata, siteViewport } from "@/components/layout/Document";
import { MobileNav } from "@/components/layout/MobileNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteIntro } from "@/components/layout/SiteIntro";
import { TranslationNotice } from "@/components/layout/TranslationNotice";
import { PwaSupport } from "@/components/pwa/PwaSupport";
import { SiteTour } from "@/components/tour/SiteTour";
import { AnimationGovernor } from "@/components/ui/AnimationGovernor";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { Snowfall } from "@/components/ui/Snowfall";
import { getScripture } from "@/lib/scripture";

export const metadata = siteMetadata;
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <Document>
      <SiteIntro />
      <AppProviders>
        <ScrollProgress />
        <AnimationGovernor />
        <Snowfall />
        <TranslationNotice />
        <SiteTour />
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter copyright={getScripture().info.copyright} />
        <MobileNav />
        <PwaSupport />
      </AppProviders>
    </Document>
  );
}
