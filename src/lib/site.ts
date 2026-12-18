export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

/** Public contact address shown on the Privacy and Terms pages. Optional. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "heysamxo@gmail.com";
export const DEVELOPER_URL = "https://www.instagram.com/hey.sammmmmmmm/";
export const LEGAL_UPDATED = "19 December 2026";
