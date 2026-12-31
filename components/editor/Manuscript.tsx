"use client";

import { EditorContent, type Editor } from "@tiptap/react";

// Pictures sit centered and never wider than the page; the one you tapped gets
// an outline so it is clear which one "Remove image" will delete. Links are
// underlined quietly.
const PICTURES =
  "[&_.ProseMirror_img]:mx-auto [&_.ProseMirror_img]:my-5 [&_.ProseMirror_img]:block [&_.ProseMirror_img]:h-auto [&_.ProseMirror_img]:max-w-full [&_.ProseMirror_img]:rounded-lg " +
  "[&_.ProseMirror_img.ProseMirror-selectednode]:outline [&_.ProseMirror_img.ProseMirror-selectednode]:outline-2 [&_.ProseMirror_img.ProseMirror-selectednode]:outline-offset-2 [&_.ProseMirror_img.ProseMirror-selectednode]:outline-text-soft";
const LINKS = "[&_.ProseMirror_a]:underline [&_.ProseMirror_a]:underline-offset-2 [&_.ProseMirror_a]:decoration-text-soft";

export function Manuscript({ editor }: { editor: Editor | null }) {
  return (
    <div className="min-h-screen bg-paper px-6 pb-40 pt-[calc(env(safe-area-inset-top)+64px)]">
      <div
        className={`manuscript mx-auto max-w-[65ch] text-text [&_.ProseMirror]:min-h-[60vh] [&_.ProseMirror]:outline-none ${PICTURES} ${LINKS}`}
        style={{
          fontFamily: "var(--manuscript-font)",
          fontSize: "var(--ms-size)",
          lineHeight: "var(--ms-lh)",
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
