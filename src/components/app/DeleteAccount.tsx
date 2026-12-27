"use client";

import { useState } from "react";
import { useAuth } from "@/components/providers/AppProviders";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { getSupabase } from "@/lib/supabase/client";

/** Phone app only: removes the account and everything kept with it (supabase/migrations/0003_delete_my_account.sql). */
export function DeleteAccount({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    setBusy(true);
    const failed = (await getSupabase()?.rpc("delete_my_account"))?.error;
    if (!failed) await signOut();
    setBusy(false);
    onClose();
    toast(failed ? "Could not delete the account. Are you online?" : "Your account is deleted");
  };
  return (
    <Sheet open={open} onClose={onClose} title="Delete account">
      <p className="pt-1 text-[0.95rem] leading-relaxed text-ink">
        This deletes the account {user?.email} and everything saved in it: highlights, notes, bookmarks, collections, plans and reading history. It cannot be undone. What is on this phone stays here.
      </p>
      <div className="mt-5 flex gap-3">
        <button type="button" onClick={onClose} className="app-press min-h-12 flex-1 rounded-full font-medium text-muted">Keep it</button>
        <button type="button" disabled={busy} onClick={remove} className="app-press min-h-12 flex-1 rounded-full bg-red-700 font-semibold text-white disabled:opacity-60">{busy ? "Deleting…" : "Delete account"}</button>
      </div>
    </Sheet>
  );
}
