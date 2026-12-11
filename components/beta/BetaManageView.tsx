"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatWordCount, timeAgo } from "@/lib/format";
import type { BetaOverview } from "@/lib/beta-types";
import { NewRoundForm } from "@/components/beta/NewRoundForm";
import { ReadersSection } from "@/components/beta/ReadersSection";

// The owner's beta-reading screen: send a round, see what has been sent and
// what readers said, and manage who can read.
export function BetaManageView({ projectId, title }: { projectId: string; title: string }) {
  const router = useRouter();
  const [data, setData] = useState<BetaOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api.get<BetaOverview>(`/api/projects/${projectId}/beta`));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load beta reading.");
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-paper pb-16 pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between px-4 py-3">
        <button onClick={() => router.back()} aria-label="Back" className="rounded-lg p-2.5 text-text active:bg-active">
          <ChevronLeft size={20} strokeWidth={1.6} />
        </button>
        <span className="text-xs font-bold tracking-[0.16em] text-text">BETA READERS</span>
        <div className="w-10" />
      </header>

      <div className="mx-auto max-w-lg px-5 pt-2">
        <div className="mb-6 rounded-2xl bg-surface p-4">
          <div className="truncate font-serif text-lg text-text">{title}</div>
          <p className="mt-1 text-sm text-text-soft">
            Readers get a frozen copy of the chapters you send. They can read it and never change it. Keep editing
            your story; to show readers the changes, send a new round.
          </p>
        </div>

        {error && <p className="mb-3 px-1 text-sm text-text-soft">{error}</p>}
        {!data && !error && <p className="px-1 text-sm text-text-soft">Loading…</p>}

        {data && (
          <>
            <section className="mb-6">
              <div className="mb-2 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Send for beta reading</div>
              {sending ? (
                <NewRoundForm
                  projectId={projectId}
                  chapters={data.chapters}
                  onCancel={() => setSending(false)}
                  onSent={() => {
                    setSending(false);
                    load();
                  }}
                />
              ) : (
                <button
                  onClick={() => setSending(true)}
                  disabled={data.chapters.length === 0}
                  className="w-full rounded-xl bg-strong py-3 text-sm font-semibold text-on-strong disabled:opacity-50"
                >
                  {data.rounds.length === 0 ? "Send for beta reading" : `Send round ${data.rounds[0].number + 1}`}
                </button>
              )}
            </section>

            {data.rounds.length > 0 && (
              <section className="mb-6">
                <div className="mb-2 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Rounds sent</div>
                <div className="space-y-2">
                  {data.rounds.map((r) => (
                    <div key={r.id} className="rounded-2xl bg-surface p-4">
                      <div className="flex items-baseline justify-between">
                        <span className="font-serif text-lg text-text">Round {r.number}</span>
                        <span className="text-xs text-text-soft">{timeAgo(r.createdAt)}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-text-soft">
                        {r.chapters.length} {r.chapters.length === 1 ? "chapter" : "chapters"} ·{" "}
                        {formatWordCount(r.chapters.reduce((sum, c) => sum + c.wordCount, 0))}
                      </div>
                      {r.note && <p className="mt-2 whitespace-pre-wrap text-sm text-text">{r.note}</p>}
                      <button
                        onClick={() => router.push(`/projects/${projectId}/beta/rounds/${r.id}`)}
                        className="mt-3 w-full rounded-xl bg-active py-2.5 text-sm font-medium text-text"
                      >
                        Feedback
                        {r.feedback && r.feedback.total > 0
                          ? ` · ${r.feedback.total}${r.feedback.open > 0 ? ` (${r.feedback.open} open)` : ""}`
                          : ""}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <ReadersSection projectId={projectId} readers={data.readers} onChange={load} />
          </>
        )}
      </div>
    </div>
  );
}
