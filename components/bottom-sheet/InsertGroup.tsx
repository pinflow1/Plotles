import type { Editor } from "@tiptap/react";
import { Link2, ImagePlus, StickyNote } from "lucide-react";
import { getInsertActions } from "@/lib/editor-commands";
import { Chip, ChipRow, GroupLabel } from "@/components/ui/Chip";

// Link and Image need @tiptap/extension-link and @tiptap/extension-image,
// which aren't in the brief's dependency list (only Underline/TextStyle/
// Color/TextAlign/Placeholder are called out beyond StarterKit) — stubbed
// rather than silently adding packages.
// Note opens the notes panel: a note on this chapter that is private to its
// writer, or shared with everyone on the story (editors only). Anyone on the
// story can write private notes, so Note is not switched off for readers.
export function InsertGroup({ editor, onNote }: { editor: Editor | null; onNote?: () => void }) {
  const real = getInsertActions(editor); // [quote, divider]
  const quote = real.find((a) => a.id === "quote")!;
  const divider = real.find((a) => a.id === "divider")!;
  const stub = (id: string, label: string, icon: typeof Link2) => ({ id, label, icon, disabled: true, run: () => {} });

  const ordered = editor
    ? [
        quote,
        stub("link", "Link", Link2),
        stub("image", "Image", ImagePlus),
        divider,
        { id: "note", label: "Note", icon: StickyNote, disabled: !onNote, run: () => onNote?.() },
      ]
    : [];

  return (
    <div>
      <GroupLabel>Insert</GroupLabel>
      <ChipRow>
        {ordered.map((action) => (
          <Chip key={action.id} {...action} />
        ))}
      </ChipRow>
    </div>
  );
}
