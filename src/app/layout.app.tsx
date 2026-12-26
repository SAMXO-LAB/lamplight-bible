import { AppBar } from "@/components/app/AppBar";
import { AppShell } from "@/components/app/AppShell";
import { AppTabs } from "@/components/app/AppTabs";
import { Screen } from "@/components/app/Screen";
import { AppProviders } from "@/components/providers/AppProviders";
import { Document, siteMetadata, siteViewport } from "@/components/layout/Document";
import { AnimationGovernor } from "@/components/ui/AnimationGovernor";
import { Snowfall } from "@/components/ui/Snowfall";

export const metadata = siteMetadata;
export const viewport = siteViewport;

/** The phone app: a bar on top with the screen's name and Back, the screen, and the tabs below. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Document>
      <AppProviders>
        <AnimationGovernor />
        <Snowfall />
        <AppBar />
        <Screen>{children}</Screen>
        <AppTabs />
        <AppShell />
      </AppProviders>
    </Document>
  );
}
