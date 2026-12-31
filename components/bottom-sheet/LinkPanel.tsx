"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { ChevronLeft } from "lucide-react";
import { normalizeLinkUrl } from "@/lib/link-url";

export function LinkPanel({ editor, onBack, onDone }: { editor: Editor | null; onBack: () => void; onDone: () => void }) {
  const [url, setUrl] = useState(() => (editor?.getAttributes("link").href as string | undefined) ?? "");
  const [error, setError] = useState<string | null>(null);

  const selection = editor?.state.selection;
  const pictureSelected = !!selection && "node" in selection; // a picture is selected, not text
  const onLink = !!editor?.isActive("link");
  const hasText = !!selection && !selection.empty && !pictureSelected;

  const hint = pictureSelected
    ? "Select some text to turn into a link."
    : onLink
      ? "Change where this link goes."
      : hasText
        ? "The selected text becomes the link."
        : "Nothing is selected, so the address itself is added as a link.";

  function apply() {
    if (!editor || pictureSelected) return;
    const href = normalizeLinkUrl(url);
    if (!href) {
      setError("That does not look like a web or email address. Try example.com.");
      return;
    }
    if (onLink || hasText) {
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    } else {
      editor
        .chain()
        .focus()
        .insertContent({ type: "text", text: url.trim(), marks: [{ type: "link", attrs: { href } }] })
        .run();
    }
    onDone();
  }

  function remove() {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    onDone();
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <button onClick={onBack} aria-label="Back" className="rounded-lg p-1 text-text-soft active:bg-active">
          <ChevronLeft size={18} strokeWidth={1.8} />
        </button>
        <span className="text-[15px] text-text">{onLink ? "Edit link" : "Add link"}</span>
      </div>

      <input
        autoFocus
        type="text"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && apply()}
        placeholder="example.com"
        disabled={pictureSelected}
        className="w-full rounded-lg border border-divider bg-transparent px-3 py-2.5 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
      />
      <p className="mt-2 text-xs text-text-soft">{error ?? hint}</p>

      <div className="mt-3 flex gap-2">
        {onLink && (
          <button onClick={remove} className="flex-1 rounded-xl bg-active py-2.5 text-sm font-medium text-text active:opacity-80">
            Remove link
          </button>
        )}
        <button
          onClick={apply}
          disabled={pictureSelected || !url.trim()}
          className="flex-1 rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong transition-opacity active:opacity-85 disabled:opacity-40"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
