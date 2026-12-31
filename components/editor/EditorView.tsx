"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor } from "@tiptap/react";
import { useLiveblocksExtension } from "@liveblocks/react-tiptap";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import { ChevronLeft, Pencil } from "lucide-react";
import type { Chapter, CollaboratorRole } from "@prisma/client";
import { api } from "@/lib/api-client";
import { useEditorPreferences } from "@/lib/editor-preferences";
import { useSessionCache } from "@/lib/session-cache";
import { useChapterSwipe } from "@/lib/use-chapter-swipe";
import { useWordCountSync } from "@/lib/use-word-count-sync";
import { Manuscript } from "@/components/editor/Manuscript";
import { SelectionToolbar } from "@/components/editor/SelectionToolbar";
import { BottomSheet } from "@/components/bottom-sheet/BottomSheet";
import { QuickToolsPopover } from "@/components/quick-tools/QuickToolsPopover";
import { NavDrawer } from "@/components/navigation/NavDrawer";

type ProjectData = {
  id: string;
  title: string;
  chapters: Chapter[];
  role: CollaboratorRole;
};

export function EditorView({
  project,
  initialChapterId,
  user,
}: {
  project: ProjectData;
  initialChapterId: string;
  user: { penName: string; avatarUrl: string | null };
}) {
  const router = useRouter();
  const [chapters, setChapters] = useState(project.chapters);
  const [activeChapterId, setActiveChapterId] = useState(initialChapterId);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [qtOpen, setQtOpen] = useState(false);
  const [qtView, setQtView] = useState<"main" | "find">("main");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const { focusMode } = useEditorPreferences();
  const sessionCache = useSessionCache();
  const canEdit = project.role === "owner" || project.role === "edit";
  const activeChapter = chapters.find((c) => c.id === activeChapterId) ?? chapters[0];

  // Liveblocks room is namespaced per project (see /api/liveblocks-auth);
  // each chapter is a distinct Yjs field within that one room so switching
  // chapters doesn't need a new room connection.
  // ASSUMPTION FLAGGED: `field` on useLiveblocksExtension is my best
  // understanding of the current @liveblocks/react-tiptap API for
  // multi-document rooms — worth a quick check against Liveblocks' docs
  // before relying on it, since it couldn't be verified without network
  // access in this environment.
  const liveblocks = useLiveblocksExtension({ field: activeChapterId, offlineSupport_experimental: true });

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({ history: false }), // Liveblocks owns undo history
        Underline,
        TextStyle,
        Color,
        TextAlign.configure({ types: ["heading", "paragraph"] }),
        // Links are edited from the bottom sheet, so tapping one while writing
        // must not leave the page (readers who can't edit can follow them).
        Link.configure({
          openOnClick: !canEdit,
          autolink: false, // typing "end.It" must not turn into a link
          linkOnPaste: true,
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
        }),
        // Pictures are stored as data: addresses inside the chapter (see lib/page-image.ts).
        ImageExtension.configure({ allowBase64: true }),
        Placeholder.configure({ placeholder: "Begin writing…" }),
        liveblocks,
      ],
      editable: canEdit,
      immediatelyRender: false,
    },
    [activeChapterId]
  );

  useWordCountSync({
    editor,
    projectId: project.id,
    chapterId: activeChapterId,
    initialWordCount: activeChapter?.wordCount ?? 0,
    enabled: canEdit,
    onSynced: (chapterId, wordCount) => {
      setChapters((prev) => prev.map((c) => (c.id === chapterId ? { ...c, wordCount } : c)));
    },
  });

  // Let the nav drawer (and a future "resume where I left off") know where
  // we are, even after navigating to Dashboard/Settings and back.
  useEffect(() => {
    if (!activeChapter) return;
    sessionCache.setCurrent({
      projectId: project.id,
      projectTitle: project.title,
      chapterId: activeChapter.id,
      chapterTitle: activeChapter.title,
      role: project.role,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapter?.id, project.id, project.title]);

  // Best-effort restore of scroll position on return to a chapter. Content
  // itself never needs restoring — Liveblocks resyncs that regardless.
  const scrollRef = useRef<number>(0);
  useEffect(() => {
    const saved = sessionCache.get(activeChapterId)?.scrollTop;
    if (saved) window.scrollTo({ top: saved });
    function onScroll() {
      scrollRef.current = window.scrollY;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      sessionCache.set(activeChapterId, { scrollTop: scrollRef.current });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapterId]);

  // Focus Mode closes the floating surfaces shortly after engaging, same
  // 240ms grace the prototype gives so the closing animation isn't cut off.
  useEffect(() => {
    if (!focusMode) return;
    const t = setTimeout(() => {
      setSheetOpen(false);
      setQtOpen(false);
    }, 240);
    return () => clearTimeout(t);
  }, [focusMode]);

  function openFindInQuickTools() {
    setSheetOpen(false);
    setQtView("find");
    setQtOpen(true);
  }

  // A short label near the top says where a swipe landed, then goes away.
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(t);
  }, [flash]);

  // Swipe on the page: left goes on to the next chapter or, after the last one,
  // adds a new chapter; right goes back to the previous chapter (and does
  // nothing on the first). A last chapter that is still empty doesn't get
  // another one after it, so a stray swipe can't pile up blank chapters.
  const addingChapter = useRef(false);
  async function swipeChapter(direction: "left" | "right") {
    const index = chapters.findIndex((c) => c.id === activeChapterId);
    if (direction === "right") {
      const previous = index > 0 ? chapters[index - 1] : undefined;
      if (!previous) return;
      setActiveChapterId(previous.id);
      setFlash(previous.title);
      window.scrollTo({ top: 0 });
      return;
    }
    const next = chapters[index + 1];
    if (next) {
      setActiveChapterId(next.id);
      setFlash(next.title);
      window.scrollTo({ top: 0 });
      return;
    }
    if (!canEdit || !editor || editor.isEmpty || addingChapter.current) return;
    addingChapter.current = true;
    try {
      const { chapter } = await api.post<{ chapter: Chapter }>(`/api/projects/${project.id}/chapters`, {});
      setChapters((prev) => [...prev, chapter]);
      setActiveChapterId(chapter.id);
      setFlash("New chapter");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setFlash(err instanceof Error ? err.message : "Couldn't add a chapter.");
    } finally {
      addingChapter.current = false;
    }
  }

  const swipe = useChapterSwipe({
    enabled: !focusMode && !sheetOpen && !qtOpen && !drawerOpen,
    onSwipe: swipeChapter,
  });

  return (
    <div className="relative">
      <header
        className={`fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] transition-opacity duration-200 ${
          focusMode ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          onClick={() => {
            setQtOpen(false);
            setSheetOpen(false);
            setDrawerOpen(true);
          }}
          aria-label="Menu"
          className="rounded-lg p-2.5 text-text active:bg-active"
        >
          <ChevronLeft size={20} strokeWidth={1.6} />
        </button>
        <span className="truncate text-sm text-text-soft">{activeChapter?.title}</span>
        <button
          onClick={() => {
            setSheetOpen(false);
            setDrawerOpen(false);
            setQtView("main");
            setQtOpen((v) => !v);
          }}
          aria-label="Quick tools"
          className="rounded-lg p-2.5 text-text active:bg-active"
        >
          <Pencil size={19} strokeWidth={1.6} />
        </button>
      </header>

      <div onTouchStart={swipe.onTouchStart} onTouchEnd={swipe.onTouchEnd} onTouchCancel={swipe.onTouchCancel}>
        <Manuscript editor={editor} />
      </div>

      {flash && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+56px)] z-30 flex justify-center px-6"
        >
          <span className="max-w-full truncate rounded-full bg-surface px-4 py-1.5 text-xs text-text shadow-[0_6px_20px_-6px_rgba(0,0,0,0.3)]">
            {flash}
          </span>
        </div>
      )}

      <SelectionToolbar editor={editor} onMore={() => setSheetOpen(true)} hidden={focusMode || sheetOpen || qtOpen} />

      <BottomSheet
        editor={editor}
        open={sheetOpen}
        onOpenChange={(v) => {
          setSheetOpen(v);
          if (v) {
            setQtOpen(false);
            setDrawerOpen(false);
          }
        }}
        onFind={openFindInQuickTools}
        projectId={project.id}
        chapters={chapters}
        activeChapterId={activeChapterId}
        canEdit={canEdit}
        isOwner={project.role === "owner"}
        onChaptersChange={setChapters}
        onSwitchChapter={setActiveChapterId}
      />

      <QuickToolsPopover
        editor={editor}
        open={qtOpen}
        onOpenChange={setQtOpen}
        view={qtView}
        onViewChange={setQtView}
        projectId={project.id}
        chapterId={activeChapterId}
        canEdit={canEdit}
      />

      <NavDrawer open={drawerOpen} onOpenChange={setDrawerOpen} user={user} active="editor" />
    </div>
  );
}
