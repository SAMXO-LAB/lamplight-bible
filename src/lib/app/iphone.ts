import { useSyncExternalStore } from "react";
import { onIphone } from "./env";

const never = () => () => {};
/** `onIphone` for drawing a page: false at first, as in the page that was made beforehand. */
export const useIphone = () => useSyncExternalStore(never, onIphone, () => false);
