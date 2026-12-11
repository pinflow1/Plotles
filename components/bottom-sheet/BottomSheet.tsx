"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type { Chapter } from "@prisma/client";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { fileToCoverDataUrl } from "@/lib/image-resize";
import { useDragSheet } from "@/lib/use-drag-sheet";
import { FormatGroup } from "@/components/bottom-sheet/FormatGroup";
import { InsertGroup } from "@/components/bottom-sheet/InsertGroup";
import { NavigateGroup } from "@/components/bottom-sheet/NavigateGroup";
import { EnvironmentGroup } from "@/components/bottom-sheet/EnvironmentGroup";
import { ProjectGroup } from "@/components/bottom-sheet/ProjectGroup";
import { ChaptersPanel } from "@/components/bottom-sheet/ChaptersPanel";
import { CollaboratorsPanel } from "@/components/bottom-sheet/CollaboratorsPanel";
import { OutlinePanel } from "@/components/bottom-sheet/OutlinePanel";
import { LinkPanel } from "@/components/bottom-sheet/LinkPanel";
import { NotesPanel } from "@/components/bottom-sheet/NotesPanel";

type Subview = "main" | "chapters" | "collaborators" | "outline" | "link" | "notes";
type CoverState = "idle" | "busy" | "done" | "error";

const COVER_NOTES: Record<CoverState, string | undefined> = {
  idle: undefined,
  busy: "Uploading…",
  done: "Updated",
  error: "Could not save, try again",
};

export function BottomSheet({
  editor,
  open,
  onOpenChange,
  onFind,
  projectId,
  chapters,
  activeChapterId,
  canEdit,
  isOwner,
  onChaptersChange,
  onSwitchChapter,
}: {
  editor: Editor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFind: () => void;
  projectId: string;
  chapters: Chapter[];
  activeChapterId: string;
  canEdit: boolean;
  isOwner: boolean;
  onChaptersChange: (chapters: Chapter[]) => void;
  onSwitchChapter: (chapterId: string) => void;
}) {
  const router = useRouter();
  const [subview, setSubview] = useState<Subview>("main");
  const [coverState, setCoverState] = useState<CoverState>("idle");
  const coverInputRef = useRef<HTMLInputElement>(null);
  const { panelRef, dimmerRef, setOpen, startDrag } = useDragSheet({ axis: "y", direction: 1, onOpenChange });

  useEffect(() => setOpen(open), [open, setOpen]);
  useEffect(() => {
    if (!open) {
      setSubview("main");
      setCoverState((s) => (s === "busy" ? s : "idle"));
    }
  }, [open]);

  async function onCoverPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same picture can be chosen again later
    if (!file || !canEdit) return;
    setCoverState("busy");
    try {
      const coverUrl = await fileToCoverDataUrl(file);
      await api.patch(`/api/projects/${projectId}`, { coverUrl });
      setCoverState("done");
    } catch {
      setCoverState("error");
    }
  }

  return (
    <>
      <input ref={coverInputRef} type="file" accept="image/*" onChange={onCoverPicked} className="hidden" />

      <div ref={dimmerRef} onClick={() => setOpen(false)} className="pointer-events-none fixed inset-0 z-40 bg-overlay opacity-0" aria-hidden="true" />

      {/* Persistent handle: tap to open, or drag from anywhere along this
          strip. Lives outside the panel so it's visible even when closed —
          sits with a fixed gap above the true edge (not flush against it)
          so it reads as a detached floating pill and stays clear of a
          mobile browser's own bottom toolbar. */}
      <button
        onPointerDown={startDrag}
        onClick={() => setOpen(true)}
        aria-label="Open writing controls"
        className="fixed inset-x-0 bottom-0 z-40 flex touch-none justify-center pb-[max(28px,calc(env(safe-area-inset-bottom)+20px))] pt-4"
      >
        <div className="flex h-7 w-14 items-center justify-center rounded-full bg-surface shadow-[0_2px_10px_rgba(0,0,0,0.18)]">
          <div className="h-1 w-7 rounded-full bg-text-soft/70" />
        </div>
      </button>

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Writing controls"
        className="fixed inset-x-0 bottom-0 z-50 max-h-[80%] overflow-y-auto scrollbar-hide rounded-t-sheet bg-paper pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-[0_-10px_30px_rgba(0,0,0,0.14)]"
      >
        <button
          onPointerDown={startDrag}
          onClick={() => setOpen(false)}
          aria-label="Close writing controls"
          className="flex w-full touch-none justify-center py-2.5"
        >
          <div className="h-1 w-9 rounded-full bg-divider" />
        </button>

        <div className="px-5 pb-4">
          {subview === "chapters" && (
            <ChaptersPanel
              projectId={projectId}
              chapters={chapters}
              activeChapterId={activeChapterId}
              canEdit={canEdit}
              onChaptersChange={onChaptersChange}
              onSwitchChapter={(id) => {
                onSwitchChapter(id);
                setOpen(false);
              }}
              onBack={() => setSubview("main")}
            />
          )}
          {subview === "collaborators" && (
            <CollaboratorsPanel projectId={projectId} isOwner={isOwner} onBack={() => setSubview("main")} />
          )}
          {subview === "outline" && <OutlinePanel editor={editor} onBack={() => setSubview("main")} />}
          {subview === "link" && (
            <LinkPanel
              editor={editor}
              onBack={() => setSubview("main")}
              onDone={() => {
                setSubview("main");
                setOpen(false);
              }}
            />
          )}
          {subview === "notes" && (
            <NotesPanel editor={editor} projectId={projectId} chapterId={activeChapterId} onBack={() => setSubview("main")} />
          )}

          {subview === "main" && (
            <>
              <FormatGroup editor={editor} />
              <InsertGroup
                editor={editor}
                canEdit={canEdit}
                onLink={() => setSubview("link")}
                onNote={() => setSubview("notes")}
                onInserted={() => setOpen(false)}
              />
              <NavigateGroup onFind={onFind} onChapters={() => setSubview("chapters")} onOutline={() => setSubview("outline")} />
              <div className="my-4 border-t border-divider" />
              <EnvironmentGroup />
              <div className="my-4 border-t border-divider" />
              <ProjectGroup
                onChapters={() => setSubview("chapters")}
                onCollaborators={() => setSubview("collaborators")}
                onCover={canEdit ? () => coverInputRef.current?.click() : null}
                coverBusy={coverState === "busy"}
                coverNote={COVER_NOTES[coverState]}
                onBeta={
                  isOwner
                    ? () => {
                        setOpen(false);
                        router.push(`/projects/${projectId}/beta`);
                      }
                    : null
                }
                onExport={
                  canEdit
                    ? () => {
                        setOpen(false);
                        router.push(`/projects/${projectId}/export`);
                      }
                    : null
                }
                onSettings={() => {
                  setOpen(false);
                  router.push("/settings");
                }}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
