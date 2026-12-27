/** True in the phone app's build (see mobile/README.md), false on the website. */
export const IN_APP = process.env.NEXT_PUBLIC_APP === "1";

/** True in the iPhone app, which marks its pages before they are drawn (components/app/start.ts). Pages are made beforehand, without knowing the phone: while drawing one, use `useIphone` (iphone.ts). */
export const onIphone = () => IN_APP && typeof window !== "undefined" && "ios" in document.documentElement.dataset;

/** The website, for links that are shared from the app and for the large files it does not carry. */
export const WEBSITE = "https://www.biblecomet.com";

/** The address the phone opens the app with, after signing in for example. */
export const APP_SCHEME = "com.biblecomet.app";

/** Address of a file that is too large for the app (narrator voices, the world's Bibles): it is fetched from the website. */
export const remote = (path: string) => (IN_APP ? WEBSITE + path : path);

/** A link other people can open. Inside the app the page's own address means nothing to anyone else. */
export const publicUrl = (path: string) => (IN_APP ? WEBSITE : window.location.origin) + path;

/** Where Supabase sends people back to after an email link or Google. */
export const authCallback = (next: string) => `${IN_APP ? `${APP_SCHEME}://auth/callback` : `${window.location.origin}/auth/callback`}?next=${next}`;
