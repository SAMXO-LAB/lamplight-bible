import type { Metadata } from "next";
import { ProfileView } from "./ProfileView";

export const metadata: Metadata = { title: "Reading journey", robots: { index: false } };

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <ProfileView />
    </div>
  );
}
