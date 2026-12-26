"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { ChevronLeft, Lock, Trash2, Users } from "lucide-react";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { NOTE_BODY_MAX, NOTE_QUOTE_MAX, type NoteOut } from "@/lib/note-types";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";

type NotesResponse = { notes: NoteOut[]; canShare: boolean };
type Audience = "me" | "all";

const AUDIENCES: SegmentedOption<Audience>[] = [
  { value: "me", label: "Only me" },
  { value: "all", label: "Collaborators" },
];

// The passage selected in the chapter right now, kept with the note so it
// says what it is about. Notes are not pinned to a spot in the text.
function selectedPassage(editor: Editor | null): string {
  if (!editor) return "";
  const { from, to, empty } = editor.state.selection;
  if (empty) return "";
  return editor.state.doc.textBetween(from, to, " ").replace(/\s+/g, " ").trim().slice(0, NOTE_QUOTE_MAX);
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export function NotesPanel({
  editor,
  projectId,
  chapterId,
  onBack,
}: {
  editor: Editor | null;
  projectId: string;
  chapterId: string;
  onBack: () => void;
}) {
  const [notes, setNotes] = useState<NoteOut[] | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [audience, setAudience] = useState<Audience>("me");
  const [quote] = useState(() => selectedPassage(editor)); // what was selected when this panel opened
  const [keepQuote, setKeepQuote] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const base = `/api/projects/${projectId}/notes`;

  useEffect(() => {
    let cancelled = false;
    api
      .get<NotesResponse>(`${base}?chapterId=${encodeURIComponent(chapterId)}`)
      .then((res) => {
        if (cancelled) return;
        setNotes(res.notes);
        setCanShare(res.canShare);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(messageOf(err, "Could not load notes."));
      });
    return () => {
      cancelled = true;
    };
  }, [base, chapterId]);

  async function save() {
    const body = text.trim();
    if (!body || saving) return;
    setSaving(true);
    setError(null);
    try {
      const { note } = await api.post<{ note: NoteOut }>(base, {
        chapterId,
        body,
        quote: keepQuote && quote ? quote : undefined,
        shared: canShare && audience === "all",
      });
      setNotes((prev) => [note, ...(prev ?? [])]);
      setText("");
      setKeepQuote(false); // the passage belongs to the note just saved, not the next one
    } catch (err) {
      setError(messageOf(err, "Could not save that note."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleShared(n: NoteOut) {
    setError(null);
    try {
      await api.patch(`${base}/${n.id}`, { shared: !n.shared });
      setNotes((prev) => prev?.map((x) => (x.id === n.id ? { ...x, shared: !n.shared } : x)) ?? prev);
    } catch (err) {
      setError(messageOf(err, "Could not change that note."));
    }
  }

  async function remove(n: NoteOut) {
    if (confirmId !== n.id) {
      setConfirmId(n.id); // first tap asks, second tap deletes
      return;
    }
    setConfirmId(null);
    setError(null);
    try {
      await api.delete(`${base}/${n.id}`);
      setNotes((prev) => prev?.filter((x) => x.id !== n.id) ?? prev);
    } catch (err) {
      setError(messageOf(err, "Could not delete that note."));
    }
  }

  const loaded = notes !== null;
  const hint = canShare && audience === "all" ? "Everyone on this story can read this note." : "Only you can read this note.";

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <button onClick={onBack} aria-label="Back" className="rounded-lg p-1 text-text-soft active:bg-active">
          <ChevronLeft size={18} strokeWidth={1.8} />
        </button>
        <span className="text-[15px] text-text">Notes</span>
      </div>

      {quote && keepQuote && (
        <div className="mb-2 flex items-start gap-2 rounded-lg bg-surface px-3 py-2">
          <p className="flex-1 text-xs italic text-text-soft">On “{clip(quote, 140)}”</p>
          <button onClick={() => setKeepQuote(false)} aria-label="Leave the passage out" className="text-sm leading-none text-text-soft">
            ×
          </button>
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={NOTE_BODY_MAX}
        rows={3}
        placeholder="Write a note about this chapter"
        className="w-full resize-none rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        {loaded && canShare ? (
          <Segmented options={AUDIENCES} value={audience} onChange={setAudience} />
        ) : (
          <span className="text-xs text-text-soft">{loaded ? "Only you can read your notes." : "Loading…"}</span>
        )}
        <button
          onClick={save}
          disabled={!text.trim() || saving}
          className="rounded-xl bg-strong px-4 py-2 text-sm font-semibold text-on-strong transition-opacity active:opacity-85 disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save note"}
        </button>
      </div>
      {loaded && canShare && <p className="mt-2 text-xs text-text-soft">{hint}</p>}
      {error && <p className="mt-2 text-xs text-text-soft">{error}</p>}

      <div className="mt-5">
        <div className="mb-2 px-1 text-[11px] uppercase tracking-[0.08em] text-text-soft">This chapter</div>
        {loadError && <p className="text-xs text-text-soft">{loadError}</p>}
        {!loadError && notes === null && <p className="text-sm text-text-soft">Loading notes…</p>}
        {notes?.length === 0 && <p className="text-sm text-text-soft">No notes on this chapter yet.</p>}

        <div className="space-y-3">
          {notes?.map((n) => (
            <div key={n.id} className="rounded-xl bg-surface p-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs text-text-soft">
                {n.shared ? <Users size={12} strokeWidth={1.8} /> : <Lock size={12} strokeWidth={1.8} />}
                <span className="truncate">{n.author}</span>
                <span className="shrink-0">· {timeAgo(n.createdAt)}</span>
                <span className="ml-auto shrink-0">{n.shared ? "Shared" : "Only you"}</span>
              </div>
              {n.quote && (
                <p className="mb-1 border-l-2 border-divider pl-2 text-xs italic text-text-soft">{clip(n.quote, 160)}</p>
              )}
              <p className="whitespace-pre-wrap break-words text-sm text-text">{n.body}</p>
              {((n.mine && (n.shared || canShare)) || n.canDelete) && (
                <div className="mt-2 flex items-center gap-4 text-xs text-text-soft">
                  {n.mine && (n.shared || canShare) && (
                    <button onClick={() => toggleShared(n)} className="active:opacity-70">
                      {n.shared ? "Make private" : "Share"}
                    </button>
                  )}
                  {n.canDelete && (
                    <button onClick={() => remove(n)} className="ml-auto flex items-center gap-1 active:opacity-70">
                      {confirmId === n.id ? (
                        "Tap again to delete"
                      ) : (
                        <>
                          <Trash2 size={12} strokeWidth={1.8} /> Delete
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
