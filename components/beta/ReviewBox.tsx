"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { BETA_FEEDBACK_MAX, type BetaFeedbackOut } from "@/lib/beta-types";
import { WriterResponse } from "@/components/beta/ReaderFeedback";

// A reader's overall review of one round: write it once, edit it any time.
export function ReviewBox({
  projectId,
  roundId,
  review,
  onSaved,
}: {
  projectId: string;
  roundId: string;
  review: BetaFeedbackOut | null;
  onSaved: (review: BetaFeedbackOut) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(review?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { feedback } = await api.post<{ feedback: BetaFeedbackOut }>(
        `/api/beta/stories/${projectId}/rounds/${roundId}/review`,
        { body: text.trim() }
      );
      onSaved(feedback);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 rounded-2xl bg-surface p-4">
      <div className="mb-1 text-xs uppercase tracking-[0.08em] text-text-soft">Your overall review</div>
      {open ? (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={BETA_FEEDBACK_MAX}
            rows={5}
            placeholder="Your overall impression of this round"
            className="w-full resize-none rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
          />
          {error && <p className="mt-2 text-sm text-text-soft">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                setText(review?.body ?? "");
                setOpen(false);
              }}
              className="flex-1 rounded-xl bg-active py-2.5 text-sm font-medium text-text"
            >
              Cancel
            </button>
            <button
              onClick={save}
              disabled={busy || !text.trim()}
              className="flex-[2] rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save review"}
            </button>
          </div>
        </>
      ) : review ? (
        <>
          <p className="whitespace-pre-wrap text-sm text-text">{review.body}</p>
          <WriterResponse f={review} />
          <button onClick={() => setOpen(true)} className="mt-2 text-xs text-text-soft active:opacity-70">
            Edit
          </button>
        </>
      ) : (
        <button onClick={() => setOpen(true)} className="w-full rounded-xl bg-active py-2.5 text-sm font-medium text-text">
          Write your overall review
        </button>
      )}
    </div>
  );
}
