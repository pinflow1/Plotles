"use client";

import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { NEXT_UP_MAX, type NextUpResponse } from "@/lib/next-up-types";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";

type Audience = "me" | "all";

const AUDIENCES: SegmentedOption<Audience>[] = [
  { value: "me", label: "Only me" },
  { value: "all", label: "Collaborators" },
];

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

/**
 * "Next up": one line, saved on this chapter, for the next sitting. It also
 * shows on the Continue Writing card. On a story with collaborators it can be
 * shared as a handoff, with the same Only me / Collaborators switch as Notes.
 * The menu is only drawn while it is open, so the line is loaded each time.
 */
export function NextUpRow({ projectId, chapterId }: { projectId: string; chapterId: string }) {
  const [data, setData] = useState<NextUpResponse | null>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [audience, setAudience] = useState<Audience>("me");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const base = `/api/projects/${projectId}/next-up`;
  const query = `?chapterId=${encodeURIComponent(chapterId)}`;

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    setSaved(false);
    api
      .get<NextUpResponse>(`${base}${query}`)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setText(res.mine?.body ?? "");
        setAudience(res.mine?.shared ? "all" : "me");
      })
      .catch((err) => {
        if (!cancelled) setError(messageOf(err, "Could not load this line."));
      });
    return () => {
      cancelled = true;
    };
  }, [base, query]);

  async function save() {
    const body = oneLine(text);
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await api.post<NextUpResponse>(base, {
        chapterId,
        body,
        shared: !!data?.canShare && audience === "all",
      });
      setData(res);
      setText(res.mine?.body ?? body);
      setSaved(true);
    } catch (err) {
      setError(messageOf(err, "Could not save that line."));
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await api.delete<NextUpResponse>(`${base}${query}`);
      setData(res);
      setText("");
      setAudience("me");
    } catch (err) {
      setError(messageOf(err, "Could not clear that line."));
    } finally {
      setBusy(false);
    }
  }

  const mine = data?.mine ?? null;
  const others = data?.others ?? [];
  const canShare = !!data?.canShare;
  const preview = mine?.body ?? others[0]?.body ?? "";
  const changed = oneLine(text) !== (mine?.body ?? "") || audience !== (mine?.shared ? "all" : "me");
  const hint =
    canShare && audience === "all"
      ? "Collaborators will see this line as a handoff."
      : "Shown on your Continue Writing card.";

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-xl px-1 py-2.5 text-left active:bg-active"
      >
        <Bookmark size={17} strokeWidth={1.6} className="text-text" />
        <span className="flex-1 text-sm text-text">Next up</span>
        {!open && preview && <span className="max-w-[45%] truncate text-xs text-text-soft">{preview}</span>}
      </button>

      {open && (
        <div className="pb-2 pl-1 pr-1">
          {others.map((o) => (
            <div key={o.id} className="mb-2 rounded-lg bg-active px-3 py-2">
              <div className="text-[11px] text-text-soft">
                {o.author} · {timeAgo(o.updatedAt)}
              </div>
              <p className="mt-0.5 break-words text-sm text-text">{o.body}</p>
            </div>
          ))}

          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value.replace(/\n/g, " "));
              setSaved(false);
            }}
            maxLength={NEXT_UP_MAX}
            rows={2}
            disabled={!data}
            placeholder="Where to pick up next time"
            className="w-full resize-none rounded-lg border border-divider bg-transparent p-2 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text disabled:opacity-60"
          />

          <div className="mt-2 flex items-center justify-between gap-2">
            {canShare ? (
              <Segmented
                options={AUDIENCES}
                value={audience}
                onChange={(v) => {
                  setAudience(v);
                  setSaved(false);
                }}
              />
            ) : (
              <span className="text-xs text-text-soft">{data ? "Only you can read this." : "Loading…"}</span>
            )}
            <button
              onClick={save}
              disabled={!oneLine(text) || busy || !changed}
              className="rounded-xl bg-strong px-4 py-2 text-sm font-semibold text-on-strong transition-opacity active:opacity-85 disabled:opacity-40"
            >
              {busy ? "Saving…" : saved && !changed ? "Saved" : "Save"}
            </button>
          </div>

          {data && <p className="mt-2 text-xs text-text-soft">{hint}</p>}
          {error && <p className="mt-2 text-xs text-text-soft">{error}</p>}
          {mine && (
            <button onClick={clear} disabled={busy} className="mt-2 text-xs text-text-soft active:opacity-70 disabled:opacity-50">
              Clear this line
            </button>
          )}
        </div>
      )}
    </div>
  );
}
