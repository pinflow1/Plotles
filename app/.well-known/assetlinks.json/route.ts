import { NextResponse } from "next/server";

// Digital Asset Links: the file that tells Android the Plotless app and this
// website belong together, so the app opens full screen instead of showing a
// browser address bar. Android reads it from /.well-known/assetlinks.json at the
// site's root. It has to be plain JSON, with no redirect.
//
// Nothing is hard-coded. The app's package name and the SHA-256 fingerprints of
// its signing keys come from two environment variables (see .env.example and
// docs/play-store.md), set once Play Console shows them, so changing them never
// needs a code change. Until they are set this serves an empty list, which is
// valid and does nothing.
export const dynamic = "force-dynamic";

// 32 bytes as 64 hex digits in pairs, with colons: AA:BB:CC:…
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export function GET() {
  const packageName = process.env.ANDROID_PACKAGE_NAME?.trim() ?? "";
  const fingerprints = (process.env.ANDROID_SHA256_FINGERPRINTS ?? "")
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter((f) => FINGERPRINT.test(f));

  const links =
    packageName && fingerprints.length > 0
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: packageName,
              sha256_cert_fingerprints: fingerprints,
            },
          },
        ]
      : [];

  // A short cache so a corrected fingerprint takes effect within minutes.
  return NextResponse.json(links, { headers: { "Cache-Control": "public, max-age=300" } });
}
