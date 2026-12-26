"use client";

import { Download } from "lucide-react";
import { promptInstall, useInstallMode } from "./install";

/** "Install the app" link. Hidden where the browser can't install it, or when it's already installed. */
export function InstallAppButton({ className = "" }: { className?: string }) {
  const mode = useInstallMode();
  if (mode === "none" || mode === "installed") return null;
  return (
    <button type="button" onClick={() => promptInstall()} className={`inline-flex items-center gap-2 ${className}`}>
      <Download className="h-4 w-4" strokeWidth={1.6} aria-hidden /> {mode === "android" ? "Get the Android app" : "Install the app"}
    </button>
  );
}
