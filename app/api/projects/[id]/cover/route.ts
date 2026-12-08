import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { COVER_DATA_URL } from "@/lib/cover-src";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

// GET /api/projects/<id>/cover?v=<fingerprint>  -> the story's cover, as an image
//
// Pages link here instead of carrying the cover's data: URL around inside their
// own data (see lib/cover-src.ts). `v` changes whenever the cover does, so the
// browser can keep the answer for good. It is private: only someone who can open
// the story can fetch it, and shared caches never hold it.
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return new NextResponse(null, { status: 401, headers: NO_STORE });

  // One query: the story, but only if this writer can open it.
  const project = await prisma.project.findFirst({
    where: { id: params.id, access: { some: { userId } } },
    select: { coverUrl: true },
  });
  const url = project?.coverUrl;
  if (!url) return new NextResponse(null, { status: 404, headers: NO_STORE });

  // data:<type>;base64,<picture> — only the plain pictures the app itself saves.
  const head = COVER_DATA_URL.exec(url);
  if (!head) return new NextResponse(null, { status: 404, headers: NO_STORE });

  const bytes = Buffer.from(url.slice(head[0].length), "base64");
  return new NextResponse(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": head[1],
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
