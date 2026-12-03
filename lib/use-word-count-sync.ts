import { useEffect, useRef } from "react";
import type { Editor } from "@tiptap/react";
import { countWords } from "@/lib/word-count";
import { api } from "@/lib/api-client";
import { localDateKey } from "@/lib/streak-calc";

const DEBOUNCE_MS = 4000;

// Edits that arrive from a collaborator fire the editor's "update" event
// too. Only changes made while this writer was actually typing (or pasting,
// cutting, dropping…) count toward their streak — otherwise it would light
// up for words someone else wrote.
const LOCAL_INPUT_EVENTS = ["beforeinput", "input", "keydown", "paste", "cut", "drop", "compositionupdate", "compositionend"];
const LOCAL_INPUT_WINDOW_MS = 2000;

export function useWordCountSync({
  editor,
  projectId,
  chapterId,
  initialWordCount,
  enabled,
  onSynced,
}: {
  editor: Editor | null;
  projectId: string;
  chapterId: string;
  initialWordCount: number;
  enabled: boolean;
  onSynced: (chapterId: string, wordCount: number) => void;
}) {
  const lastSynced = useRef(initialWordCount);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    lastSynced.current = initialWordCount;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId]);

  useEffect(() => {
    if (!editor || !enabled) return;
    const ed = editor; // const capture — narrowing on `editor` itself doesn't survive into the closures below

    function flush(count: number) {
      if (count === lastSynced.current) return;
      lastSynced.current = count;
      onSynced(chapterId, count);
      // localDate is the writer's own calendar day, so writing late at night
      // (or early in the morning) lands in the right cell, not UTC's.
      api.patch(`/api/projects/${projectId}/chapters/${chapterId}`, { wordCount: count, localDate: localDateKey() }).catch(() => {
        // Best-effort — a missed sync just means today's log undercounts
        // slightly, not a broken chapter. Not worth surfacing to the writer.
      });
    }

    // Fails open: if the editor's DOM can't be reached, every update counts
    // as local (the old behavior) rather than nothing syncing at all.
    let dom: HTMLElement | undefined;
    try {
      dom = ed.view.dom;
    } catch {
      dom = undefined;
    }
    const inputTarget = dom;
    let lastLocalInput = 0;
    const markLocal = () => {
      lastLocalInput = Date.now();
    };
    if (inputTarget) LOCAL_INPUT_EVENTS.forEach((t) => inputTarget.addEventListener(t, markLocal, true));

    function onUpdate() {
      if (inputTarget && Date.now() - lastLocalInput > LOCAL_INPUT_WINDOW_MS) return;
      const count = countWords(ed.getText());
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => flush(count), DEBOUNCE_MS);
    }

    ed.on("update", onUpdate);
    return () => {
      ed.off("update", onUpdate);
      if (inputTarget) LOCAL_INPUT_EVENTS.forEach((t) => inputTarget.removeEventListener(t, markLocal, true));
      if (timer.current) {
        clearTimeout(timer.current);
        // Flush immediately on unmount/chapter switch rather than losing
        // whatever was typed in the last few debounce seconds.
        flush(countWords(ed.getText()));
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, enabled, projectId, chapterId]);
}
