"use client";

import { actions, getState, useLibrary } from "@/lib/library/store";

export const SAVED_COLLECTION = "Saved verses";

function savedId() {
  return Object.values(getState().collections).find((c) => !c.deleted && c.name === SAVED_COLLECTION)?.id;
}

export function useSavedVerse(ref: string) {
  const saved = useLibrary((s) => Object.values(s.collections).some((c) => !c.deleted && c.name === SAVED_COLLECTION && c.keys.includes(ref)));
  const toggle = () => {
    let id = savedId();
    if (!id) id = actions.createCollection(SAVED_COLLECTION, "Verses you have saved");
    if (saved) actions.removeFromCollection(id, ref);
    else actions.addToCollection(id, [ref]);
    return !saved;
  };
  return { saved, toggle };
}
