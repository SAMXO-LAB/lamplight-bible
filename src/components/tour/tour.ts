/** Starting the guided tour from anywhere, and remembering that a visitor has answered the offer. */
const KEY = "bc:tour";
const EVENT = "bc:tour-start";

export function startTour() {
  window.dispatchEvent(new Event(EVENT));
}

export function onTourStart(run: () => void) {
  window.addEventListener(EVENT, run);
  return () => window.removeEventListener(EVENT, run);
}

export function tourAnswered() {
  try {
    return Boolean(localStorage.getItem(KEY));
  } catch {
    return true; // no storage: the offer would come back on every page
  }
}

export function answerTour() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {}
}
