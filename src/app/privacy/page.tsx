import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage, LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Bible Comet stores, why, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      kicker="Privacy Policy"
      title="Your privacy"
      intro="Bible Comet is free to read and you never need an account. We collect as little as we can, we never sell your data, and we do not show ads or track you across other sites."
    >
      <LegalSection id="without-account" title="Reading without an account">
        <p>
          If you do not sign in, everything you do stays in your own browser: your theme and reading settings, highlights, notes, bookmarks,
          collections, reading progress, and any drawings or writing you add to a chapter. It is kept in your browser’s local storage and is never sent to us.
          Clearing your browser data removes it.
        </p>
      </LegalSection>

      <LegalSection id="account" title="If you create an account">
        <p>You can sign up with an email address and password, or with Google. We then store:</p>
        <ul>
          <li><strong>Account details:</strong> your email address and the name you give us. Passwords are stored only in hashed form by our sign-in provider; we never see them.</li>
          <li><strong>From Google, if you use it:</strong> your name, email address and profile picture. We do not get your Google password, contacts, files or anything else.</li>
          <li><strong>Your reading data:</strong> highlights, notes, bookmarks, collections, reading progress and history, reading-plan progress, your daily streak and your preferences, so they can follow you across devices.</li>
        </ul>
        <p>Drawings on chapters stay on the device where you made them, even when you are signed in.</p>
      </LegalSection>

      <LegalSection id="use" title="How we use it">
        <ul>
          <li>To sign you in and keep you signed in.</li>
          <li>To save and sync your reading data between your devices.</li>
          <li>To send emails you ask for, such as confirming your address or resetting your password.</li>
        </ul>
        <p>We do not sell, rent or share your data for advertising, and we do not use it to train AI models. Your notes and highlights are private: only you can read them.</p>
      </LegalSection>

      <LegalSection id="cookies" title="Cookies and local storage">
        <p>
          We use only what the site needs to work: sign-in cookies that keep you logged in, and local storage for your settings and reading data.
          There are no advertising or tracking cookies.
        </p>
      </LegalSection>

      <LegalSection id="services" title="Services we rely on">
        <ul>
          <li><strong>Supabase</strong> runs our sign-in and stores account data in a secured database, where each person’s rows are readable only by them.</li>
          <li><strong>Vercel</strong> hosts the website. Like any web host it keeps short-lived technical logs, such as IP addresses and browser type, to keep the site running and secure.</li>
          <li><strong>Google</strong> handles “Sign in with Google” if you choose it, under Google’s own privacy policy.</li>
        </ul>
        <p>These providers may store data on servers outside your country. They process it only to provide their service to us.</p>
      </LegalSection>

      <LegalSection id="retention" title="Keeping and deleting your data">
        <p>
          We keep your account data for as long as your account exists. You can delete any note, highlight or collection yourself at any time.
          To delete your whole account and everything linked to it, open You in the phone app and tap Delete account. You can also contact us (see below) from the
          email address on the account, and we will remove it within 30 days.
        </p>
      </LegalSection>

      <LegalSection id="rights" title="Your rights">
        <p>
          You can ask to see the data we hold about you, correct it, receive a copy, or have it deleted. You can also withdraw consent by deleting
          your account. These rights apply under laws such as India’s Digital Personal Data Protection Act and, where relevant, the GDPR.
        </p>
      </LegalSection>

      <LegalSection id="security" title="Security">
        <p>All traffic to Bible Comet is encrypted (HTTPS). Account data is protected by database rules so that one person can never read another’s data. No system is perfectly secure, but we work to protect what you trust us with.</p>
      </LegalSection>

      <LegalSection id="children" title="Children">
        <p>Anyone can read without an account. Accounts are meant for people aged 13 and over; children younger than that should sign up only with a parent or guardian’s permission.</p>
      </LegalSection>

      <LegalSection id="changes" title="Changes to this policy">
        <p>If we change this policy, we will update the date at the top of this page. For larger changes we will make a clear note on the site.</p>
      </LegalSection>

      <LegalSection id="contact" title="Contact">
        <ContactLine />
        <p>See also our <Link href="/terms" className="underline underline-offset-4 hover:text-ink">Terms of Use</Link>.</p>
      </LegalSection>
    </LegalPage>
  );
}
