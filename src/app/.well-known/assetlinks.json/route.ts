/**
 * Digital Asset Links: tells Android that the Bible Comet Play Store app belongs to this website,
 * so the app opens the site full screen with no browser address bar.
 *
 * Set in Vercel:
 *   ANDROID_SHA256_CERT_FINGERPRINTS  the SHA-256 fingerprint(s) from Play Console → Test and release →
 *                                     App integrity → App signing (comma-separated if more than one)
 *   ANDROID_PACKAGE_NAME              optional, defaults to com.biblecomet.app
 */
export const dynamic = "force-static";

export function GET() {
  const pkg = process.env.ANDROID_PACKAGE_NAME || "com.biblecomet.app";
  const prints = (process.env.ANDROID_SHA256_CERT_FINGERPRINTS || "")
    .split(/[\s,]+/)
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const body = prints.length
    ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } }]
    : [];
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
