"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import type { BetaFeedbackForOwner, BetaRoundFeedbackOut } from "@/lib/beta-types";
import { FeedbackCard } from "@/components/beta/FeedbackCard";

// Everything readers said about one round, by chapter, with how many readers
// have read each chapter. The owner replies and marks things addressed here.
export function RoundFeedbackView({ projectId, roundId }: { projectId: string; roundId: string }) {
  const router = useRouter();
  const [data, setData] = useState<BetaRoundFeedbackOut | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<BetaRoundFeedbackOut>(`/api/projects/${projectId}/beta/rounds/${roundId}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this round."));
  }, [projectId, roundId]);

  function change(next: BetaFeedbackForOwner) {
    setData((d) => (d ? { ...d, feedback: d.feedback.map((f) => (f.id === next.id ? next : f)) } : d));
  }

  const reviews = data?.feedback.filter((f) => f.kind === "review") ?? [];

  return (
    <div className="min-h-screen bg-paper pb-16 pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between px-4 py-3">
        <button
          onClick={() => router.push(`/projects/${projectId}/beta`)}
          aria-label="Back"
          className="rounded-lg p-2.5 text-text active:bg-active"
        >
          <ChevronLeft size={20} strokeWidth={1.6} />
        </button>
        <span className="text-xs font-bold tracking-[0.16em] text-text">
          {data ? `ROUND ${data.round.number}` : "BETA READERS"}
        </span>
        <div className="w-10" />
      </header>

      <div className="mx-auto max-w-lg px-5 pt-2">
        {error && <p className="px-1 text-sm text-text-soft">{error}</p>}
        {!data && !error && <p className="px-1 text-sm text-text-soft">Loading…</p>}

        {data && (
          <>
            <div className="mb-6 rounded-2xl bg-surface p-4">
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-lg text-text">Round {data.round.number}</span>
                <span className="text-xs text-text-soft">{timeAgo(data.round.createdAt)}</span>
              </div>
              <div className="mt-0.5 text-xs text-text-soft">
                {data.readerCount} {data.readerCount === 1 ? "reader" : "readers"} reading now
              </div>
              {data.round.note && <p className="mt-2 whitespace-pre-wrap text-sm text-text">{data.round.note}</p>}
            </div>

            {reviews.length > 0 && (
              <section className="mb-6">
                <div className="mb-2 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Overall reviews</div>
                <div className="space-y-2">
                  {reviews.map((f) => (
                    <FeedbackCard key={f.id} projectId={projectId} item={f} onChange={change} />
                  ))}
                </div>
              </section>
            )}

            {data.chapters.map((c) => {
              const items = data.feedback.filter((f) => f.chapterId === c.id);
              return (
                <section key={c.id} className="mb-6">
                  <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
                    <span className="min-w-0 truncate text-xs uppercase tracking-[0.08em] text-text-soft">{c.title}</span>
                    <span className="shrink-0 text-xs text-text-soft">
                      read by {c.readCount} of {data.readerCount}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="px-1 text-sm text-text-soft">No feedback on this chapter yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {items.map((f) => (
                        <FeedbackCard key={f.id} projectId={projectId} item={f} onChange={change} />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
