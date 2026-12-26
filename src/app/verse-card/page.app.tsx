import type { Metadata } from "next";
import { Suspense } from "react";
import { CardOfRef } from "@/components/app/CardOfRef";

export const metadata: Metadata = { title: "Verse card studio", description: "Create beautiful Scripture images for Instagram, WhatsApp and more." };

export default function VerseCardPage() {
  return <Suspense><CardOfRef /></Suspense>;
}
