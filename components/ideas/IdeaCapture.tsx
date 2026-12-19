"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Lightbulb } from "lucide-react";
import type { Idea } from "@prisma/client";
import { api, ApiError } from "@/lib/api-client";
import { useEditorPreferences } from "@/lib/editor-preferences";
import { useKeyboardInset } from "@/lib/use-keyboard-inset";
import { Popup, PopupButton } from "@/components/ui/Popup";

// Signed-in screens only. A whitelist on purpose: login/register (and the "/"
// redirect) never show the button, and a new signed-in route has to opt in
// here. Left out on purpose: /ideas (that page is already a capture form) and
// /dashboard (its header already has its own lightbulb).
const SHOW_ON = ["/projects", "/settings", "/editor", "/collaborate"];

/**
 * Floating lightbulb: drop an idea from any signed-in screen without leaving
 * what you're doing. Mounted once in the root layout. Tap → small capture
 * pop-up → Save; the idea goes to /api/ideas and the same
 * "plotless:idea-added" event the menu's quick-jot box uses, so the Ideas
 * page and the Dashboard preview pick it up at once.
 */
export function IdeaCapture() {
  const pathname = usePathname() ?? "";
  const { focusMode } = useEditorPreferences();
  const keyboard = useKeyboardInset();

  const [open, setOpen] = useState(false);
  // Kept across closing and reopening (and across screens) until it's saved,
  // so a stray tap on the backdrop never costs anyone their idea.
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const inEditor = pathname === "/editor" || pathname.startsWith("/editor/");
  const onSignedInScreen = SHOW_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // Focus Mode is one global setting that outlives the editor page, so it
  // only hides the button while you're actually in the editor.
  const visible = onSignedInScreen && !(inEditor && focusMode);

  // Moving to another screen closes the pop-up; the draft stays.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2200);
    return () => clearTimeout(t);
  }, [saved]);

  async function save() {
    const body = draft.trim();
    if (!body || saving) return;
    setSaving(true);
    setError(null);
    try {
      const { idea } = await api.post<{ idea: Idea }>("/api/ideas", { body });
      setDraft("");
      setOpen(false);
      setSaved(true);
      window.dispatchEvent(new CustomEvent<Idea>("plotless:idea-added", { detail: idea }));
    } catch (err) {
      // The text stays in the box — a failed save loses nothing.
      setError(
        err instanceof ApiError ? err.message : "Couldn't reach Plotless. Your idea is still here — try again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!visible) return null;

  // Resting spot is bottom-right. In the editor it sits above the swipe-up
  // handle strip (a full-width tap target along the bottom edge); elsewhere
  // just above the safe area. While the keyboard is up it rides on top of it.
  const resting = inEditor
    ? "calc(max(28px, env(safe-area-inset-bottom) + 20px) + 56px)"
    : "calc(env(safe-area-inset-bottom) + 16px)";
  const bottom = keyboard ? `${keyboard + 12}px` : resting;

  return (
    <>
      {/* Below the editor's selection toolbar (z-30), the quick-tools popover
          and both dimmers (z-40), and the drawer / writing-controls panels (z-50). */}
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        aria-label="Capture an idea"
        style={{ bottom }}
        className="fixed right-4 z-[25] flex h-11 w-11 touch-manipulation items-center justify-center rounded-full border border-divider bg-surface text-text shadow-[0_6px_18px_rgba(0,0,0,0.16)] transition-transform active:scale-95"
      >
        <Lightbulb size={19} strokeWidth={1.6} />
      </button>

      {saved && (
        <div
          role="status"
          style={{ bottom: `calc(${bottom} + 52px)` }}
          className="fixed right-4 z-[25] rounded-full bg-strong px-3 py-1.5 text-xs font-medium text-on-strong shadow-[0_6px_18px_rgba(0,0,0,0.16)]"
        >
          Saved to Ideas
        </div>
      )}

      <Popup
        open={open}
        onClose={() => setOpen(false)}
        icon={Lightbulb}
        scene="sparks"
        title="New idea"
        description="Jot it down now. You'll find it in Ideas."
        placement="bottom"
        actions={
          <>
            <PopupButton variant="secondary" onClick={() => setOpen(false)}>
              Not now
            </PopupButton>
            <PopupButton onClick={save} disabled={!draft.trim() || saving}>
              {saving ? "Saving…" : "Save idea"}
            </PopupButton>
          </>
        }
      >
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              save();
            }
          }}
          rows={3}
          aria-label="Idea"
          placeholder="A line, a character, a what-if…"
          className="pl-pop-field"
        />
        {error && (
          <p role="alert" className="pl-pop-note">
            {error}
          </p>
        )}
      </Popup>
    </>
  );
}
