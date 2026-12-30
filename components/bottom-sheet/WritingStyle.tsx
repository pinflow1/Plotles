"use client";

import { useState } from "react";
import { Stepper } from "@/components/ui/Stepper";
import { api } from "@/lib/api-client";
import { MODE_INFO, modeHasCap, type Mode } from "@/lib/collaboration-modes";

// How the story is written now, and whether the owner can change it (see
// lib/style-change.ts for when).
export type StyleState = {
  mode: Mode;
  maxParticipants: number | null;
  canChange: boolean;
  reason: string | null;
};

// What a style means for the story, shown when it is picked.
const HINTS: Partial<Record<Mode, string>> = {
  duo: "After saving, invite your partner from the search below.",
  anonymous_duo: "A writer you don’t know will be matched to this story from Find Stories. You’ll both start out anonymous.",
  multiple: "Invite the writers you want, up to the limit you set.",
  public: "Writers can find this story in Find Stories, see its title, description, genres and preview, and ask to join.",
  public_anonymous: "Writers can find this story in Find Stories and ask to join. They appear as Anonymous Writers.",
  private: "Only people you invite can take part.",
  private_anonymous: "Only people you invite can take part, and they appear as Anonymous Writers.",
};

export function WritingStyle({
  projectId,
  style,
  onChanged,
}: {
  projectId: string;
  style: StyleState;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>(style.mode);
  const [useCap, setUseCap] = useState(style.maxParticipants !== null && modeHasCap(style.mode));
  const [cap, setCap] = useState(style.maxParticipants ?? 5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = MODE_INFO.find((m) => m.value === style.mode);
  const nextCap = modeHasCap(mode) && useCap ? cap : null;
  const unchanged = mode === style.mode && (!modeHasCap(mode) || nextCap === style.maxParticipants);

  function start() {
    setMode(style.mode);
    setUseCap(style.maxParticipants !== null && modeHasCap(style.mode));
    setCap(style.maxParticipants ?? 5);
    setError(null);
    setOpen(true);
  }

  function pick(next: Mode) {
    setMode(next);
    if (!modeHasCap(next)) setUseCap(false);
  }

  async function save() {
    if (unchanged || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/api/projects/${projectId}/style`, {
        collaborationMode: mode,
        maxParticipants: nextCap ?? undefined,
      });
      setOpen(false);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change that.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="mb-4 rounded-2xl bg-surface p-4">
        <div className="text-[11px] uppercase tracking-[0.06em] text-text-soft">Writing style</div>
        <div className="mt-1 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[15px] text-text">{current?.label ?? style.mode}</div>
            <div className="text-xs text-text-soft">
              {current?.description}
              {style.maxParticipants && modeHasCap(style.mode) ? ` Up to ${style.maxParticipants} writers.` : ""}
            </div>
          </div>
          {style.canChange && (
            <button onClick={start} className="shrink-0 rounded-lg bg-active px-3 py-1.5 text-xs font-medium text-text">
              Change
            </button>
          )}
        </div>
        {!style.canChange && style.reason && <p className="mt-2 text-xs text-text-soft">{style.reason}</p>}
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-2xl bg-surface p-4">
      <div className="mb-2 text-[11px] uppercase tracking-[0.06em] text-text-soft">Writing style</div>
      <div className="overflow-hidden rounded-xl border border-divider">
        {MODE_INFO.map((m, i) => (
          <button
            key={m.value}
            onClick={() => pick(m.value)}
            className={`flex w-full items-start gap-3 px-3 py-2.5 text-left ${i > 0 ? "border-t border-divider" : ""} ${
              mode === m.value ? "bg-active" : ""
            }`}
          >
            <span
              className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border-[1.5px] ${
                mode === m.value ? "border-strong bg-strong" : "border-divider"
              }`}
            />
            <span className="min-w-0">
              <span className="block text-[15px] text-text">{m.label}</span>
              <span className="block text-xs text-text-soft">{m.description}</span>
            </span>
          </button>
        ))}
      </div>

      {mode !== style.mode && HINTS[mode] && <p className="mt-3 text-xs text-text-soft">{HINTS[mode]}</p>}

      {modeHasCap(mode) && (
        <div className="mt-3">
          <label className="flex items-center justify-between py-1">
            <span className="text-sm text-text">Limit total writers</span>
            <input type="checkbox" checked={useCap} onChange={(e) => setUseCap(e.target.checked)} className="h-4 w-4 accent-[var(--strong)]" />
          </label>
          {useCap && (
            <div className="mt-1 flex items-center justify-between rounded-xl bg-active px-3 py-2.5">
              <span className="text-sm text-text-soft">Including you</span>
              <Stepper value={cap} onDecrease={() => setCap((v) => v - 1)} onIncrease={() => setCap((v) => v + 1)} min={2} max={50} />
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-3 text-xs text-text-soft">{error}</p>}

      <div className="mt-4 flex gap-2">
        <button onClick={() => setOpen(false)} disabled={busy} className="flex-1 rounded-xl bg-active py-2.5 text-sm font-medium text-text disabled:opacity-60">
          Cancel
        </button>
        <button
          onClick={save}
          disabled={busy || unchanged}
          className="flex-[2] rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save style"}
        </button>
      </div>
    </div>
  );
}
