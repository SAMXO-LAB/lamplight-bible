"use client";

import { Download } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { checkForUpdate, DOWNLOAD, onUpdate, updateLater, updateState, type Release } from "@/lib/app/update";
import { Group, Row } from "./ui";

const NOTHING = { installed: "", release: null, later: false };
const useUpdate = () => useSyncExternalStore(onUpdate, updateState, () => NOTHING);

/** Phone app only: on the home screen while a newer version waits. */
export function UpdateCard() {
  const { release, later } = useUpdate();
  const [open, setOpen] = useState(false);
  if (!release) return null;
  return (
    <>
      {!later && <Group><Row icon={Download} label="Update available" note={`Bible Comet ${release.name}`} onClick={() => setOpen(true)} /></Group>}
      <UpdateSheet release={release} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Phone app only: the row in You that shows the version and looks for a newer one. */
export function UpdateRow() {
  const toast = useToast();
  const { release, installed } = useUpdate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const look = async () => {
    if (release) return setOpen(true);
    if (busy) return;
    setBusy(true);
    const found = await checkForUpdate();
    setBusy(false);
    if (found === "new") setOpen(true);
    else toast(found === "current" ? "You have the newest version" : "Could not check. Are you online?");
  };
  return (
    <>
      <Row icon={Download} label={release ? "Update available" : "Check for updates"} value={busy ? "Checking…" : release?.name ?? installed} onClick={look} plain={!release} />
      {release && <UpdateSheet release={release} open={open} onClose={() => setOpen(false)} />}
    </>
  );
}

function UpdateSheet({ release, open, onClose }: { release: Release; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={`Bible Comet ${release.name}`}>
      <div className="pt-1 text-[0.95rem] leading-relaxed text-ink">
        <ul className="list-disc space-y-1 pl-5 marker:text-accent">{release.news.map((n) => <li key={n}>{n}</li>)}</ul>
        <p className="mt-4 text-muted">The new version ({release.size}) downloads in your browser. When it is done, open it and tap Update. Everything you saved stays.</p>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={() => { updateLater(); onClose(); }} className="app-press min-h-12 flex-1 rounded-full font-medium text-muted">Later</button>
          {/* an outside address: the phone opens it in its browser */}
          <a href={DOWNLOAD} target="_blank" rel="noreferrer" onClick={onClose} className="app-main flex-1">Update</a>
        </div>
      </div>
    </Sheet>
  );
}
