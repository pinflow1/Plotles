"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import type { Block } from "@/lib/export/book";
import { api } from "@/lib/api-client";
import { formatWordCount, timeAgo } from "@/lib/format";
import type { BetaStoryOut } from "@/lib/beta-types";
import { BlockText } from "@/components/beta/BlockText";

type Chapter = { title: string; blocks: Block[] };

// A beta reader's view of a story: the rounds the writer sent, and each
// frozen chapter to read. Read-only.
export function ReaderView({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [story, setStory] = useState<BetaStoryOut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null); // title of the chapter being read
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [chapterError, setChapterError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<BetaStoryOut>(`/api/beta/stories/${projectId}`)
      .then(setStory)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not open this story."));
  }, [projectId]);

  async function openChapter(id: string, title: string) {
    setOpen(title);
    setChapter(null);
    setChapterError(null);
    window.scrollTo({ top: 0 });
    try {
      setChapter(await api.get<Chapter>(`/api/beta/stories/${projectId}/chapters/${id}`));
    } catch (err) {
      setChapterError(err instanceof Error ? err.message : "Could not open that chapter.");
    }
  }

  if (open !== null) {
    return (
      <div className="min-h-screen bg-paper pb-24 pt-[env(safe-area-inset-top)]">
        <header className="flex items-center justify-between px-4 py-3">
          <button onClick={() => setOpen(null)} aria-label="Back to chapters" className="rounded-lg p-2.5 text-text active:bg-active">
            <ChevronLeft size={20} strokeWidth={1.6} />
          </button>
          <span className="max-w-[60%] truncate text-sm text-text-soft">{story?.title}</span>
          <div className="w-10" />
        </header>
        <div className="mx-auto max-w-[65ch] px-6 pt-4">
          <h1 className="mb-8 font-serif text-3xl text-text">{chapter?.title ?? open}</h1>
          {chapterError ? (
            <p className="text-sm text-text-soft">{chapterError}</p>
          ) : chapter ? (
            <BlockText blocks={chapter.blocks} />
          ) : (
            <p className="text-sm text-text-soft">Loading…</p>
          )}
          <p className="mt-12 border-t border-divider pt-4 text-xs text-text-soft">
            A private copy shared with you for feedback. Please don’t copy or share it.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper pb-16 pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between px-4 py-3">
        <button onClick={() => router.push("/collaborate")} aria-label="Back" className="rounded-lg p-2.5 text-text active:bg-active">
          <ChevronLeft size={20} strokeWidth={1.6} />
        </button>
        <span className="text-xs font-bold tracking-[0.16em] text-text">BETA READING</span>
        <div className="w-10" />
      </header>

      <div className="mx-auto max-w-lg px-5 pt-2">
        {error && <p className="px-1 text-sm text-text-soft">{error}</p>}
        {!story && !error && <p className="px-1 text-sm text-text-soft">Loading…</p>}

        {story && (
          <>
            <div className="mb-5 rounded-2xl bg-surface p-4">
              <div className="font-serif text-xl text-text">{story.title}</div>
              <div className="mt-0.5 text-sm text-text-soft">by {story.owner}</div>
              <p className="mt-3 text-xs leading-relaxed text-text-soft">
                This story isn’t published. Please read it here only, and don’t copy or share it. Plotless can’t stop
                screenshots, so this relies on you.
              </p>
            </div>

            {story.rounds.length === 0 && (
              <p className="px-1 text-sm text-text-soft">The writer hasn’t sent anything yet. Check back soon.</p>
            )}

            {story.rounds.map((r, idx) => (
              <section key={r.id} className="mb-6">
                <div className="mb-2 flex items-baseline justify-between px-1">
                  <span className="text-xs uppercase tracking-[0.08em] text-text-soft">
                    Round {r.number}
                    {idx === 0 && story.rounds.length > 1 ? " · latest" : ""}
                  </span>
                  <span className="text-xs text-text-soft">{timeAgo(r.createdAt)}</span>
                </div>
                {r.note && (
                  <div className="mb-2 rounded-2xl bg-surface p-4">
                    <div className="mb-1 text-xs text-text-soft">From the writer</div>
                    <p className="whitespace-pre-wrap text-sm text-text">{r.note}</p>
                  </div>
                )}
                <div className="rounded-2xl bg-surface">
                  {r.chapters.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => openChapter(c.id, c.title)}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left first:rounded-t-2xl last:rounded-b-2xl [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider active:bg-active"
                    >
                      <span className="min-w-0 flex-1 truncate text-[15px] text-text">{c.title}</span>
                      <span className="shrink-0 text-xs text-text-soft">{formatWordCount(c.wordCount)}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
