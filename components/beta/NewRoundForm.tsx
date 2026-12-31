"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatWordCount } from "@/lib/format";
import { BETA_NOTE_MAX, type BetaChapterOut } from "@/lib/beta-types";

// Choose chapters and send them out as a new round: a frozen copy of what is
// written right now.
export function NewRoundForm({
  projectId,
  chapters,
  onSent,
  onCancel,
}: {
  projectId: string;
  chapters: BetaChapterOut[];
  onSent: () => void;
  onCancel: () => void;
}) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(chapters.filter((c) => c.wordCount > 0).map((c) => c.id)));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function send() {
    if (picked.size === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/projects/${projectId}/beta/rounds`, {
        chapterIds: chapters.filter((c) => picked.has(c.id)).map((c) => c.id),
        note: note.trim() || undefined,
      });
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send that.");
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="mb-2 text-[15px] text-text">Which chapters?</div>
      <div className="mb-4 rounded-xl border border-divider">
        {chapters.map((c) => {
          const on = picked.has(c.id);
          return (
            <button
              key={c.id}
              onClick={() => toggle(c.id)}
              className="flex w-full items-center gap-3 px-3 py-3 text-left [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider active:bg-active"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                  on ? "border-text bg-strong text-on-strong" : "border-divider"
                }`}
              >
                {on && <Check size={13} strokeWidth={2.4} />}
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px] text-text">{c.title}</span>
              <span className="shrink-0 text-xs text-text-soft">{formatWordCount(c.wordCount)}</span>
            </button>
          );
        })}
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={BETA_NOTE_MAX}
        rows={3}
        placeholder="What would you like feedback on? (optional)"
        className="w-full resize-none rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
      />
      <p className="mt-2 text-xs text-text-soft">
        Readers get a frozen copy of these chapters as they are now. Later edits don’t change it.
      </p>
      {error && <p className="mt-2 text-sm text-text-soft">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button onClick={onCancel} disabled={busy} className="flex-1 rounded-xl bg-active py-2.5 text-sm font-medium text-text disabled:opacity-60">
          Cancel
        </button>
        <button
          onClick={send}
          disabled={busy || picked.size === 0}
          className="flex-[2] rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-50"
        >
          {busy ? "Sending…" : `Send ${picked.size} ${picked.size === 1 ? "chapter" : "chapters"}`}
        </button>
      </div>
    </div>
  );
}
