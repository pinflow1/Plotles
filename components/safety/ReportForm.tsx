"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { REPORT_DETAILS_MAX, REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import type { ReportTarget } from "@/lib/safety";

/** Pick a reason, add a few words if you like, send. Lives inside the Report / Block sheet. */
export function ReportForm({ target, onSent }: { target: ReportTarget; onSent: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!reason || sending) return;
    setSending(true);
    setError(null);
    try {
      await api.post("/api/reports", { ...target, reason, details: details.trim() || undefined });
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your report. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm text-text-soft">What&rsquo;s wrong?</p>
      <div role="radiogroup" aria-label="Reason" className="rounded-2xl bg-surface">
        {REPORT_REASONS.map((r) => {
          const selected = reason === r.id;
          return (
            <button
              key={r.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setReason(r.id)}
              className="flex w-full items-center justify-between px-4 py-3 text-left first:rounded-t-2xl last:rounded-b-2xl [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider active:bg-active"
            >
              <span className="text-[15px] text-text">{r.label}</span>
              <span
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 rounded-full border ${selected ? "border-strong bg-strong" : "border-divider"}`}
              />
            </button>
          );
        })}
      </div>

      {/* 16px text on purpose: anything smaller makes iOS Safari zoom the page on focus. */}
      <textarea
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        maxLength={REPORT_DETAILS_MAX}
        rows={3}
        aria-label="More details"
        placeholder="Anything else we should know? (optional)"
        className="mt-3 w-full resize-none rounded-xl border border-divider bg-transparent px-3 py-2.5 text-base text-text outline-none placeholder:text-text-soft focus-visible:border-text"
      />
      <p className="mt-1 text-right text-xs text-text-soft">
        {details.length}/{REPORT_DETAILS_MAX}
      </p>

      {error && <p className="mt-2 text-sm text-text-soft">{error}</p>}

      <button
        type="button"
        onClick={send}
        disabled={!reason || sending}
        className="mt-3 flex w-full items-center justify-center rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-40"
      >
        {sending ? "Sending…" : "Send report"}
      </button>
    </div>
  );
}
