import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The simple terms for using Bible Comet.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      kicker="Terms of Use"
      title="Terms of use"
      intro="Bible Comet is a free place to read and reflect on Scripture. By using the site you agree to these simple terms."
    >
      <LegalSection id="use" title="Using Bible Comet">
        <p>
          The site is free to use for personal reading, study, teaching and worship. Please do not misuse it: do not try to break or overload it,
          get into other people’s accounts, or use it for anything unlawful.
        </p>
      </LegalSection>

      <LegalSection id="account" title="Your account">
        <p>
          An account is optional. If you create one, keep your password safe and give a real email address. You are responsible for what happens under
          your account. We may suspend an account that is used to abuse the site.
        </p>
      </LegalSection>

      <LegalSection id="scripture" title="Scripture text">
        <p>
          The Bible translations on the site (KJV, BSB and WEB) are in the public domain and are shown word for word from their sources. See{" "}
          <Link href="/about#licensing" className="underline underline-offset-4 hover:text-ink">About &amp; licensing</Link> for details.
        </p>
      </LegalSection>

      <LegalSection id="content" title="Our content and yours">
        <p>
          The design, chapter guides, picture stories, illustrations and code of Bible Comet belong to us. You may share verse cards and screenshots for
          personal and non-commercial use.
        </p>
        <p>
          Your notes, highlights and drawings are yours. We store them only to provide the service to you, as described in our{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection id="guides" title="Chapter guides">
        <p>
          Chapter guides, summaries and picture-story captions are written to help you read. They are not Scripture and may contain mistakes;
          drafts are labelled as drafts. Always read the text itself.
        </p>
      </LegalSection>

      <LegalSection id="warranty" title="No guarantees">
        <p>
          We work to keep Bible Comet accurate and available, but it is provided “as is”, without warranties. To the extent the law allows, we are not
          liable for any loss that comes from using the site, including lost notes or drawings, so keep a copy of anything important to you.
        </p>
      </LegalSection>

      <LegalSection id="changes" title="Changes">
        <p>We may update these terms or the site from time to time. The date at the top shows the latest version. If you keep using the site after a change, you accept the new terms.</p>
      </LegalSection>

      <LegalSection id="law" title="Governing law">
        <p>These terms are governed by the laws of India.</p>
      </LegalSection>

      <LegalSection id="contact" title="Contact">
        <ContactLine />
      </LegalSection>
    </LegalPage>
  );
}
