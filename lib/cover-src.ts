// A story's cover lives in the database as a data: URL: the picture itself,
// written out as text, often 100 KB or more. Pages used to hand that text
// straight to the browser, so Dashboard, Projects and the story page each
// downloaded every cover again on every visit. They now hand over a short link
// to /api/projects/<id>/cover instead. The browser keeps what that returns, so
// a cover is downloaded once, not once per page.

type CoverSource = { id: string; coverUrl: string | null };

// What a cover looks like when this app saved it (see lib/image-resize.ts):
// data:image/jpeg;base64,<picture>. It is also everything the cover route will
// serve: plain raster pictures only, since an SVG can carry script. A cover that
// doesn't match is left exactly as it was stored, so odd ones behave as before.
export const COVER_DATA_URL = /^data:(image\/(?:jpeg|png|gif|webp));base64,/;

// A short fingerprint of the picture, used only to tell the browser "this is a
// different cover" so it fetches again. FNV-1a over the text.
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${text.length.toString(36)}-${(hash >>> 0).toString(36)}`;
}

/** What to put in an <img src> for this story's cover, or null if it has none. */
export function coverSrc(project: CoverSource): string | null {
  const url = project.coverUrl;
  if (!url) return null;
  // Only the pictures the route can serve become a link; an ordinary web address or an odd format is used as it is.
  if (!COVER_DATA_URL.test(url)) return url;
  return `/api/projects/${encodeURIComponent(project.id)}/cover?v=${fingerprint(url)}`;
}
