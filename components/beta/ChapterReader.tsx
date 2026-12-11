"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft } from "lucide-react";
import type { Block } from "@/lib/export/book";
import { api } from "@/lib/api-client";
import { BETA_FEEDBACK_MAX, BETA_QUOTE_MAX, type BetaFeedbackOut } from "@/lib/beta-types";
import { BlockText, type Highlight } from "@/components/beta/BlockText";
import { ReaderFeedback } from "@/components/beta/ReaderFeedback";

type Payload = { title: string; blocks: Block[]; read: boolean; feedback: BetaFeedbackOut[] };
type Anchor = { blockIndex: number; startOffset: number; endOffset: number; quote: string };

function blockOf(node: Node | null): HTMLElement | null {
  if (!node) return null;
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return (el?.closest("[data-block]") as HTMLElement | null) ?? null;
}

// The passage selected inside one block of the chapter, as offsets into that
// block's text. A selection that runs across blocks is not used.
function readAnchor(root: HTMLElement): Anchor | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const block = blockOf(range.startContainer);
  if (!block || block !== blockOf(range.endContainer) || !root.contains(block)) return null;

  const before = document.createRange();
  before.selectNodeContents(block);
  before.setEnd(range.startContainer, range.startOffset);
  const raw = range.toString();
  const quote = raw.replace(/\s+/g, " ").trim().slice(0, BETA_QUOTE_MAX);
  if (!quote) return null;
  const startOffset = before.toString().length;
  return { blockIndex: Number(block.dataset.block), startOffset, endOffset: startOffset + raw.length, quote };
}

function sameAnchor(a: Anchor | null, b: Anchor | null): boolean {
  return a === b || (!!a && !!b && a.blockIndex === b.blockIndex && a.startOffset === b.startOffset && a.endOffset === b.endOffset);
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

// Reading one frozen chapter: select a passage to comment on it, say what you
// thought of the chapter, and mark it read.
export function ChapterReader({
  projectId,
  chapterId,
  title,
  storyTitle,
  onBack,
  onReadChange,
}: {
  projectId: string;
  chapterId: string;
  title: string;
  storyTitle: string;
  onBack: () => void;
  onReadChange: (chapterId: string, read: boolean) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Anchor | null>(null); // the text selected right now
  const [composing, setComposing] = useState<Anchor | null>(null); // the passage being commented on
  const [comment, setComment] = useState("");
  const [thoughts, setThoughts] = useState("");
  const [busy, setBusy] = useState<"comment" | "chapter" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const base = `/api/beta/stories/${projectId}/chapters/${chapterId}`;

  useEffect(() => {
    window.scrollTo({ top: 0 });
    api
      .get<Payload>(base)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not open that chapter."));
  }, [base]);

  useEffect(() => {
    function onSelect() {
      const root = rootRef.current;
      const next = root ? readAnchor(root) : null;
      setPending((prev) => (sameAnchor(prev, next) ? prev : next));
    }
    document.addEventListener("selectionchange", onSelect);
    return () => document.removeEventListener("selectionchange", onSelect);
  }, []);

  const highlights = useMemo<Highlight[]>(
    () =>
      (data?.feedback ?? []).flatMap((f) =>
        f.kind === "comment" && f.blockIndex !== null && f.startOffset !== null && f.endOffset !== null
          ? [{ blockIndex: f.blockIndex, start: f.startOffset, end: f.endOffset }]
          : []
      ),
    [data?.feedback]
  );
  // Kept as one element so tracking a selection does not redraw the whole chapter.
  const text = useMemo(() => (data ? <BlockText blocks={data.blocks} highlights={highlights} /> : null), [data?.blocks, highlights]);

  async function send(kind: "comment" | "chapter", body: string, anchor?: Anchor): Promise<boolean> {
    setBusy(kind);
    setFormError(null);
    try {
      const { feedback } = await api.post<{ feedback: BetaFeedbackOut }>(`${base}/feedback`, { kind, body, ...anchor });
      setData((d) => (d ? { ...d, feedback: [...d.feedback, feedback] } : d));
      return true;
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save that.");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function saveComment() {
    if (!composing || !comment.trim()) return;
    if (await send("comment", comment.trim(), composing)) {
      setComposing(null);
      setComment("");
      window.getSelection()?.removeAllRanges();
    }
  }

  async function saveThoughts() {
    if (!thoughts.trim()) return;
    if (await send("chapter", thoughts.trim())) setThoughts("");
  }

  async function removeFeedback(f: BetaFeedbackOut) {
    try {
      await api.delete(`/api/beta/feedback/${f.id}`);
      setData((d) => (d ? { ...d, feedback: d.feedback.filter((x) => x.id !== f.id) } : d));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not delete that.");
    }
  }

  async function toggleRead() {
    if (!data) return;
    const next = !data.read;
    setData({ ...data, read: next });
    onReadChange(chapterId, next);
    try {
      await api.post(`${base}/read`, { read: next });
    } catch {
      setData((d) => (d ? { ...d, read: !next } : d));
      onReadChange(chapterId, !next);
    }
  }

  return (
    <div className="min-h-screen bg-paper pb-40 pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between px-4 py-3">
        <button onClick={onBack} aria-label="Back to chapters" className="rounded-lg p-2.5 text-text active:bg-active">
          <ChevronLeft size={20} strokeWidth={1.6} />
        </button>
        <span className="max-w-[60%] truncate text-sm text-text-soft">{storyTitle}</span>
        <div className="w-10" />
      </header>

      <div className="mx-auto max-w-[65ch] select-text px-6 pt-4">
        <h1 className="mb-3 font-serif text-3xl text-text">{data?.title ?? title}</h1>

        {error ? (
          <p className="text-sm text-text-soft">{error}</p>
        ) : !data ? (
          <p className="text-sm text-text-soft">Loading…</p>
        ) : (
          <>
            <p className="mb-8 text-xs text-text-soft">Select a passage to comment on it.</p>
            <div ref={rootRef}>{text}</div>

            <section className="mt-10 border-t border-divider pt-6">
              <div className="mb-2 text-xs uppercase tracking-[0.08em] text-text-soft">Your thoughts on this chapter</div>
              <textarea
                value={thoughts}
                onChange={(e) => setThoughts(e.target.value)}
                maxLength={BETA_FEEDBACK_MAX}
                rows={4}
                placeholder="What worked, what did not, how it felt to read"
                className="w-full resize-none rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
              />
              <button
                onClick={saveThoughts}
                disabled={!thoughts.trim() || busy !== null}
                className="mt-2 w-full rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-50"
              >
                {busy === "chapter" ? "Sending…" : "Send"}
              </button>
              {formError && !composing && <p className="mt-2 text-sm text-text-soft">{formError}</p>}
            </section>

            {data.feedback.length > 0 && (
              <section className="mt-8">
                <div className="mb-2 text-xs uppercase tracking-[0.08em] text-text-soft">Your feedback on this chapter</div>
                <ReaderFeedback items={data.feedback} onDelete={removeFeedback} />
              </section>
            )}

            <button
              onClick={toggleRead}
              className={`mt-8 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold ${
                data.read ? "bg-active text-text" : "bg-strong text-on-strong"
              }`}
            >
              {data.read ? (
                <>
                  <Check size={16} strokeWidth={2.2} /> Marked as read
                </>
              ) : (
                "Mark chapter as read"
              )}
            </button>
            <p className="mt-8 border-t border-divider pt-4 text-xs text-text-soft">
              A private copy shared with you for feedback. Please don’t copy or share it.
            </p>
          </>
        )}
      </div>

      {pending && !composing && (
        <button
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setComposing(pending)}
          className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-full bg-strong px-5 py-3 text-sm font-semibold text-on-strong shadow-[0_4px_16px_rgba(0,0,0,0.25)]"
        >
          Comment on selection
        </button>
      )}

      {composing && (
        <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-paper p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-[0_-10px_30px_rgba(0,0,0,0.14)]">
          <p className="mb-2 border-l-2 border-divider pl-2 text-xs italic text-text-soft">{clip(composing.quote, 140)}</p>
          <textarea
            autoFocus
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={BETA_FEEDBACK_MAX}
            rows={3}
            placeholder="Your comment"
            className="w-full resize-none rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
          />
          {formError && <p className="mt-2 text-sm text-text-soft">{formError}</p>}
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                setComposing(null);
                setComment("");
                setFormError(null);
              }}
              className="flex-1 rounded-xl bg-active py-2.5 text-sm font-medium text-text"
            >
              Cancel
            </button>
            <button
              onClick={saveComment}
              disabled={!comment.trim() || busy !== null}
              className="flex-[2] rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-50"
            >
              {busy === "comment" ? "Saving…" : "Save comment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
