import type { ArtStatus } from "@/content/chapters";

const LABEL: Record<ArtStatus, string> = {
  needed: "Atmospheric scene · illustration not yet commissioned",
  commissioned: "Atmospheric scene · illustration commissioned",
  in_review: "Atmospheric scene · illustration in review",
  approved: "Original illustration",
};

export function ArtStatusBadge({ status, artist }: { status: ArtStatus; artist?: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/60 px-3 py-1 text-[0.7rem] tracking-wide text-muted backdrop-blur">
      <span className={`h-1.5 w-1.5 rounded-full ${status === "approved" ? "bg-emerald-500" : status === "needed" ? "bg-faint" : "bg-accent"}`} />
      {LABEL[status]}
      {status === "approved" && artist ? ` by ${artist}` : ""}
    </span>
  );
}
