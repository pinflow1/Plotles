"use client";

import { REPORT_DETAILS_MAX, REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";

/**
 * The middle of the Report pop-up: pick a reason, add a few words if you like.
 * It only draws the choices. SafetyHost keeps them, because the Send button sits
 * in the pop-up's own button row, outside this form.
 */
export function ReportForm({
  reason,
  details,
  error,
  onReason,
  onDetails,
}: {
  reason: ReportReason | null;
  details: string;
  error: string | null;
  onReason: (reason: ReportReason) => void;
  onDetails: (details: string) => void;
}) {
  return (
    <>
      <div role="radiogroup" aria-label="Reason" className="pl-pop-rows">
        {REPORT_REASONS.map((r) => (
          <button key={r.id} type="button" role="radio" aria-checked={reason === r.id} onClick={() => onReason(r.id)} className="pl-pop-row">
            <span className="pl-pop-row-title">{r.label}</span>
            <span aria-hidden="true" className="pl-pop-radio" />
          </button>
        ))}
      </div>

      <textarea
        value={details}
        onChange={(e) => onDetails(e.target.value)}
        maxLength={REPORT_DETAILS_MAX}
        rows={3}
        aria-label="More details"
        placeholder="Anything else we should know? (optional)"
        className="pl-pop-field"
      />
      <p className="pl-pop-counter">
        {details.length}/{REPORT_DETAILS_MAX}
      </p>

      {error ? (
        <p role="alert" className="pl-pop-note">
          {error}
        </p>
      ) : null}
    </>
  );
}
