"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatWordCount, timeAgo } from "@/lib/format";
import type { BetaFeedbackOut, BetaStoryOut } from "@/lib/beta-types";
import { ChapterReader } from "@/components/beta/ChapterReader";
import { ReviewBox } from "@/components/beta/ReviewBox";

// A beta reader's view of a story: the rounds the writer sent, each frozen
// chapter to read and comment on, and an overall review per round. Read-only:
// readers never change the story.
export function ReaderView({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [story, setStory] = useState<BetaStoryOut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string; title: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setStory(await api.get<BetaStoryOut>(`/api/beta/stories/${projectId}`));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open this story.");
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  function markRead(chapterId: string, read: boolean) {
    setStory((s) =>
      s
        ? {
            ...s,
            rounds: s.rounds.map((r) => ({
              ...r,
              chapters: r.chapters.map((c) => (c.id === chapterId ? { ...c, read } : c)),
            })),
          }
        : s
    );
  }

  function setReview(roundId: string, review: BetaFeedbackOut) {
    setStory((s) => (s ? { ...s, rounds: s.rounds.map((r) => (r.id === roundId ? { ...r, review } : r)) } : s));
  }

  if (open) {
    return (
      <ChapterReader
        projectId={projectId}
        chapterId={open.id}
        title={open.title}
        storyTitle={story?.title ?? ""}
        onBack={() => setOpen(null)}
        onReadChange={markRead}
      />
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
                      onClick={() => setOpen({ id: c.id, title: c.title })}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left first:rounded-t-2xl last:rounded-b-2xl [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider active:bg-active"
                    >
                      <span className="min-w-0 flex-1 truncate text-[15px] text-text">{c.title}</span>
                      {c.read && <Check size={15} strokeWidth={2} className="shrink-0 text-text-soft" />}
                      <span className="shrink-0 text-xs text-text-soft">{formatWordCount(c.wordCount)}</span>
                    </button>
                  ))}
                </div>
                <ReviewBox
                  key={`${r.id}-${r.review?.id ?? "none"}`}
                  projectId={projectId}
                  roundId={r.id}
                  review={r.review ?? null}
                  onSaved={(review) => setReview(r.id, review)}
                />
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
