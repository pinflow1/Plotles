"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_FONT_ID, FONTS, fontStack, isFontId } from "@/lib/fonts";

// An id from the catalog in lib/fonts.ts.
export type FontChoice = string;
export type LineSpacing = "compact" | "comfortable" | "spacious";

export const FONT_LABELS: Record<string, string> = Object.fromEntries(FONTS.map((f) => [f.id, f.label]));

export const LINE_SPACING_VALUES: Record<LineSpacing, string> = {
  compact: "1.35",
  comfortable: "1.72",
  spacious: "2.05",
};

const MIN_SIZE = 14;
const MAX_SIZE = 24;
const STORAGE_KEY = "plotless-writing-prefs";

type Persisted = { fontFamily: FontChoice; textSize: number; lineSpacing: LineSpacing };
const DEFAULTS: Persisted = { fontFamily: DEFAULT_FONT_ID, textSize: 17, lineSpacing: "comfortable" };

type EditorPreferencesValue = Persisted & {
  focusMode: boolean;
  setFontFamily: (f: FontChoice) => void;
  setTextSize: (n: number) => void;
  nudgeTextSize: (delta: 1 | -1) => void;
  setLineSpacing: (s: LineSpacing) => void;
  setFocusMode: (on: boolean) => void;
};

const EditorPreferencesContext = createContext<EditorPreferencesValue | null>(null);

export function EditorPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Persisted>(DEFAULTS);
  const [focusMode, setFocusModeState] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) ?? {};
        // A font that was saved but is no longer in the catalog falls back to the default.
        setPrefs({ ...DEFAULTS, ...parsed, fontFamily: isFontId(parsed.fontFamily) ? parsed.fontFamily : DEFAULT_FONT_ID });
      }
    } catch {
      // ignore malformed storage
    }
  }, []);

  // Push the writing-environment prefs onto the CSS variables the
  // manuscript's typography reads, same as the prototype.
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--ms-size", `${prefs.textSize}px`);
    root.setProperty("--ms-lh", LINE_SPACING_VALUES[prefs.lineSpacing]);
    root.setProperty("--manuscript-font", fontStack(prefs.fontFamily));
  }, [prefs]);

  const persist = useCallback((next: Persisted) => {
    setPrefs(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const setFontFamily = useCallback(
    (f: FontChoice) => persist({ ...prefs, fontFamily: f }),
    [prefs, persist]
  );
  const setTextSize = useCallback(
    (n: number) => persist({ ...prefs, textSize: Math.max(MIN_SIZE, Math.min(MAX_SIZE, n)) }),
    [prefs, persist]
  );
  const nudgeTextSize = useCallback((delta: 1 | -1) => setTextSize(prefs.textSize + delta), [prefs.textSize, setTextSize]);
  const setLineSpacing = useCallback(
    (s: LineSpacing) => persist({ ...prefs, lineSpacing: s }),
    [prefs, persist]
  );

  // Focus mode closes the sheet/popover shortly after engaging, same
  // 240ms grace the prototype gives so the closing animation isn't cut off.
  const setFocusMode = useCallback((on: boolean) => setFocusModeState(on), []);

  const value = useMemo<EditorPreferencesValue>(
    () => ({ ...prefs, focusMode, setFontFamily, setTextSize, nudgeTextSize, setLineSpacing, setFocusMode }),
    [prefs, focusMode, setFontFamily, setTextSize, nudgeTextSize, setLineSpacing, setFocusMode]
  );

  return <EditorPreferencesContext.Provider value={value}>{children}</EditorPreferencesContext.Provider>;
}

export function useEditorPreferences() {
  const ctx = useContext(EditorPreferencesContext);
  if (!ctx) throw new Error("useEditorPreferences must be used within EditorPreferencesProvider");
  return ctx;
}
