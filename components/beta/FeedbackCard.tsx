"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { BETA_REPLY_MAX, type BetaFeedbackForOwner, type BetaFeedbackOut } from "@/lib/beta-types";

// One piece of feedback as the owner sees it: who said it, the passage, what
// they said, and where the owner can reply and mark it addressed.
export function FeedbackCard({
  projectId,
  item,
  onChange,
}: {
  projectId: string;
  item: BetaFeedbackForOwner;
  onChange: (next: BetaFeedbackForOwner) => void;
}) {
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState(item.reply ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: { reply?: string; addressed?: boolean }): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const { feedback } = await api.patch<{ feedback: BetaFeedbackOut }>(
        `/api/projects/${projectId}/beta/feedback/${item.id}`,
        body
      );
      onChange({ ...item, ...feedback });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function sendReply() {
    if (await patch({ reply: text })) setReplying(false);
  }

  return (
    <div className={`rounded-2xl bg-surface p-4 ${item.addressed ? "opacity-70" : ""}`}>
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-text-soft">
        <span className="truncate">
          {item.reader} · {timeAgo(item.createdAt)}
        </span>
        {item.addressed && <span className="shrink-0 font-semibold text-text">Addressed</span>}
      </div>
      {item.quote && (
        <p className="mb-1 border-l-2 border-divider pl-2 text-xs italic text-text-soft">{item.quote}</p>
      )}
      <p className="whitespace-pre-wrap text-sm text-text">{item.body}</p>

      {item.reply && !replying && (
        <div className="mt-2 rounded-lg bg-active px-3 py-2 text-xs text-text">
          <span className="whitespace-pre-wrap">You: {item.reply}</span>
        </div>
      )}

      {replying && (
        <div className="mt-2">
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={BETA_REPLY_MAX}
            rows={3}
            placeholder="Your reply"
            className="w-full resize-none rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
          />
          <div className="mt-2 flex gap-2">
            <button onClick={() => setReplying(false)} className="flex-1 rounded-xl bg-active py-2 text-sm font-medium text-text">
              Cancel
            </button>
            <button
              onClick={sendReply}
              disabled={busy}
              className="flex-[2] rounded-xl bg-strong py-2 text-sm font-semibold text-on-strong disabled:opacity-50"
            >
              {busy ? "Sending…" : "Send reply"}
            </button>
          </div>
        </div>
      )}

      <div className="mt-2 flex items-center gap-4 text-xs text-text-soft">
        {!replying && (
          <button
            onClick={() => {
              setText(item.reply ?? "");
              setReplying(true);
            }}
            className="active:opacity-70"
          >
            {item.reply ? "Edit reply" : "Reply"}
          </button>
        )}
        <button
          onClick={() => patch({ addressed: !item.addressed })}
          disabled={busy}
          className="ml-auto active:opacity-70"
        >
          {item.addressed ? "Reopen" : "Mark addressed"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-text-soft">{error}</p>}
    </div>
  );
}
