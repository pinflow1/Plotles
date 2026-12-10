"use client";

import { useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Link2, ImagePlus, StickyNote, Trash2 } from "lucide-react";
import { getInsertActions, type EditorAction } from "@/lib/editor-commands";
import { insertPageImage } from "@/lib/page-image";
import { Chip, ChipRow, GroupLabel } from "@/components/ui/Chip";

// Note opens the notes panel: a note on this chapter that is private to its
// writer, or shared with everyone on the story (editors only). Anyone on the
// story can write private notes, so Note is not switched off for readers.
export function InsertGroup({
  editor,
  canEdit = true,
  onLink,
  onNote,
  onInserted,
}: {
  editor: Editor | null;
  canEdit?: boolean;
  onLink?: () => void;
  onNote?: () => void;
  onInserted?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same picture can be chosen again later
    if (!file || !editor) return;
    setError(null);
    setBusy(true);
    try {
      await insertPageImage(editor, file);
      onInserted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that picture.");
    } finally {
      setBusy(false);
    }
  }

  const ed = editor;
  const actions: EditorAction[] = [];
  if (ed) {
    const base = getInsertActions(ed);
    const quote = base.find((a) => a.id === "quote");
    const divider = base.find((a) => a.id === "divider");
    const pictureSelected = canEdit && ed.isActive("image");
    actions.push(
      ...(quote ? [quote] : []),
      { id: "link", label: "Link", icon: Link2, isActive: ed.isActive("link"), disabled: !canEdit || !onLink, run: () => onLink?.() },
      { id: "image", label: busy ? "Adding…" : "Image", icon: ImagePlus, disabled: !canEdit || busy, run: () => fileRef.current?.click() },
      ...(pictureSelected
        ? [{ id: "remove-image", label: "Remove image", icon: Trash2, run: () => ed.chain().focus().deleteSelection().run() }]
        : []),
      ...(divider ? [divider] : []),
      { id: "note", label: "Note", icon: StickyNote, disabled: !onNote, run: () => onNote?.() }
    );
  }

  return (
    <div>
      <GroupLabel>Insert</GroupLabel>
      <ChipRow>
        {actions.map((action) => (
          <Chip key={action.id} {...action} />
        ))}
      </ChipRow>
      {error && <p className="mt-1 px-1 text-xs text-text-soft">{error}</p>}
      <input ref={fileRef} type="file" accept="image/*" onChange={onPicked} className="hidden" />
    </div>
  );
}
