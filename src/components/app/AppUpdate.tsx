"use client";

import { Download } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { allowUpdates, checkForUpdate, DOWNLOAD, NO_UPDATE, onUpdate, startUpdate, stopUpdate, takeGoOn, updateLater, updateState, type Release } from "@/lib/app/update";
import { Group, Row } from "./ui";

const useUpdate = () => useSyncExternalStore(onUpdate, updateState, () => NO_UPDATE);
const percent = (done: number) => `${Math.floor(done * 100)}%`;

/** Phone app only: on the home screen while a newer version waits. */
export function UpdateCard() {
  const { release, later, step, done, goOn } = useUpdate();
  const [touched, setTouched] = useState<boolean>();
  const open = touched ?? goOn;
  if (!release) return null;
  return (
    <>
      {(!later || step === "ready") && <Group><Row icon={Download} label={step === "download" ? "Downloading the update" : step === "ready" ? "Update ready to install" : "Update available"} note={`Bible Comet ${release.name}`} value={step === "download" ? percent(done) : undefined} onClick={() => setTouched(true)} /></Group>}
      <UpdateSheet release={release} open={open} onClose={() => setTouched(false)} />
    </>
  );
}

/** Phone app only: the row in You that shows the version and looks for a newer one. */
export function UpdateRow() {
  const toast = useToast();
  const { release, installed, step, done } = useUpdate();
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
      <Row icon={Download} label={release ? "Update available" : "Check for updates"} value={busy ? "Checking…" : step === "download" ? percent(done) : release?.name ?? installed} onClick={look} plain={!release} />
      {release && <UpdateSheet release={release} open={open} onClose={() => setOpen(false)} />}
    </>
  );
}

const WRONG = {
  offline: "The download stopped. Check your internet and try again.",
  space: "Your phone is too full. Make some room and try again.",
  failed: "The update did not work.",
};

function UpdateSheet({ release, open, onClose }: { release: Release; open: boolean; onClose: () => void }) {
  const { step, done } = useUpdate();
  const seen = useRef(open);
  useEffect(() => { seen.current = open; return () => { seen.current = false; }; }, [open]);
  const watching = () => seen.current;
  const start = () => void startUpdate(watching);
  useEffect(() => { if (open && takeGoOn()) void startUpdate(() => seen.current); }, [open]);
  const wrong = step === "offline" || step === "space" || step === "failed" ? WRONG[step] : "";
  return (
    <Sheet open={open} onClose={onClose} title={step === "allow" ? "Allow updates" : `Bible Comet ${release.name}`}>
      <div className="pt-1 text-[0.95rem] leading-relaxed text-ink">
        {step === "allow" ? (
          <>
            <p>Your phone asks for this once. Tap Allow, then turn on the switch for Bible Comet and go back.</p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={onClose} className="app-press min-h-12 flex-1 rounded-full font-medium text-muted">Later</button>
              <button type="button" onClick={() => void allowUpdates(watching)} className="app-main flex-1">Allow</button>
            </div>
          </>
        ) : step === "download" || step === "install" ? (
          <>
            <div role="progressbar" aria-label="Update" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(done * 100)} className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full origin-left rounded-full bg-accent transition-transform duration-200" style={{ transform: `scaleX(${done})` }} />
            </div>
            <p className="mt-3 flex justify-between font-medium" aria-live="polite">
              <span>{step === "download" ? "Downloading" : "Installing"}</span>
              {step === "download" && <span className="tabular-nums text-muted">{percent(done)} of {release.size}</span>}
            </p>
            <p className="mt-2 text-muted">Bible Comet closes to finish the update. Open it again after a few seconds.</p>
            {step === "download" && <button type="button" onClick={() => void stopUpdate()} className="app-press mt-3 min-h-12 w-full rounded-full font-medium text-muted">Cancel</button>}
          </>
        ) : (
          <>
            <ul className="list-disc space-y-1 pl-5 marker:text-accent">{release.news.map((n) => <li key={n}>{n}</li>)}</ul>
            {wrong ? <p className="mt-4 font-medium" role="alert">{wrong}</p> : <p className="mt-4 text-muted">{step === "ready" ? "It is downloaded." : `${release.size}.`} Everything you saved stays.</p>}
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => { updateLater(); onClose(); }} className="app-press min-h-12 flex-1 rounded-full font-medium text-muted">Later</button>
              <button type="button" onClick={start} className="app-main flex-1">{wrong ? "Try again" : step === "ready" ? "Install" : "Update"}</button>
            </div>
            {/* the way out when this phone does not let the app do it: an outside address, which opens in the browser */}
            {step === "failed" && <a href={DOWNLOAD} target="_blank" rel="noreferrer" onClick={onClose} className="mt-3 block py-2 text-center text-muted underline underline-offset-4">Download it in the browser</a>}
          </>
        )}
      </div>
    </Sheet>
  );
}
