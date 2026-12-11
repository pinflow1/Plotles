"use client";

import { useState } from "react";
import type { BetaFeedbackOut } from "@/lib/beta-types";

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

// The writer's answer to a piece of feedback, if they have given one.
export function WriterResponse({ f }: { f: BetaFeedbackOut }) {
  if (!f.reply && !f.addressed) return null;
  return (
    <div className="mt-2 rounded-lg bg-active px-3 py-2 text-xs text-text">
      {f.addressed && <span className="mr-2 font-semibold">Addressed</span>}
      {f.reply && <span className="whitespace-pre-wrap">Writer: {f.reply}</span>}
    </div>
  );
}

// A reader's own comments and chapter feedback, with the writer's replies.
export function ReaderFeedback({ items, onDelete }: { items: BetaFeedbackOut[]; onDelete: (f: BetaFeedbackOut) => void }) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function remove(f: BetaFeedbackOut) {
    if (confirmId !== f.id) {
      setConfirmId(f.id); // first tap asks, second tap deletes
      return;
    }
    setConfirmId(null);
    onDelete(f);
  }

  return (
    <div className="space-y-2">
      {items.map((f) => (
        <div key={f.id} className="rounded-2xl bg-surface p-4">
          {f.quote && (
            <p className="mb-1 border-l-2 border-divider pl-2 text-xs italic text-text-soft">{clip(f.quote, 160)}</p>
          )}
          <p className="whitespace-pre-wrap text-sm text-text">{f.body}</p>
          <WriterResponse f={f} />
          <button onClick={() => remove(f)} className="mt-2 text-xs text-text-soft active:opacity-70">
            {confirmId === f.id ? "Tap again to delete" : "Delete"}
          </button>
        </div>
      ))}
    </div>
  );
}
