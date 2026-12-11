"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, Check } from "lucide-react";
import { LINE_SPACING_VALUES, type LineSpacing, useEditorPreferences } from "@/lib/editor-preferences";
import { FONT_GROUPS, FONTS, fontLabel } from "@/lib/fonts";
import { useTheme } from "@/lib/theme-context";
import { Stepper } from "@/components/ui/Stepper";
import { Segmented } from "@/components/ui/Segmented";
import { Accordion } from "@/components/quick-tools/Accordion";

// Swatches are filtered to the 3 of 5 brand colors that stay readable
// against the current theme's background — Casper reads almost identical
// in lightness to Clay White (light mode), and Charcoal reads almost
// identical to Deep Black (dark mode), so those two are hidden per-theme.
const SWATCHES: Record<"light" | "dark", { value: string; name: string }[]> = {
  light: [
    { value: "#242424", name: "Charcoal" },
    { value: "#111111", name: "Deep Black" },
    { value: "#8E8E8E", name: "Gray" },
  ],
  dark: [
    { value: "#D8D2C4", name: "Clay White" },
    { value: "#C9C7C2", name: "Casper" },
    { value: "#8E8E8E", name: "Gray" },
  ],
};

const ALIGN_OPTIONS = [
  { value: "left", icon: AlignLeft },
  { value: "center", icon: AlignCenter },
  { value: "right", icon: AlignRight },
  { value: "justify", icon: AlignJustify },
] as const;

export function TextAppearanceGroup({
  editor,
  openAccordion,
  setOpenAccordion,
}: {
  editor: Editor | null;
  openAccordion: string | null;
  setOpenAccordion: (id: string | null) => void;
}) {
  const { fontFamily, setFontFamily, textSize, nudgeTextSize, lineSpacing, setLineSpacing } = useEditorPreferences();
  const { resolvedTheme } = useTheme();
  const toggle = (id: string) => setOpenAccordion(openAccordion === id ? null : id);
  const currentColor = editor?.getAttributes("textStyle").color as string | undefined;
  const currentAlign = (["left", "center", "right", "justify"] as const).find((a) => editor?.isActive({ textAlign: a })) ?? "left";

  return (
    <div className="space-y-0.5">
      <Accordion id="font" label="Font" open={openAccordion === "font"} onToggle={toggle} value={fontLabel(fontFamily)}>
        {/* Each name is drawn in its own typeface, so a font can be picked by how it looks. Tapping one
            applies it to the manuscript at once. */}
        <FontList open={openAccordion === "font"} current={fontFamily} onPick={(id) => setFontFamily(id)} />
      </Accordion>

      <Row label="Text Size">
        <Stepper value={textSize} onDecrease={() => nudgeTextSize(-1)} onIncrease={() => nudgeTextSize(1)} min={14} max={24} unit="px" />
      </Row>

      <Accordion id="color" label="Text Color" open={openAccordion === "color"} onToggle={toggle}>
        <div className="flex gap-3 pb-2">
          {SWATCHES[resolvedTheme].map((s) => (
            <button
              key={s.value}
              aria-label={s.name}
              onClick={() => editor?.chain().focus().setColor(s.value).run()}
              className="h-6 w-6 rounded-full"
              style={{
                backgroundColor: s.value,
                boxShadow: currentColor === s.value ? `0 0 0 2px var(--surface), 0 0 0 3.5px var(--strong)` : undefined,
              }}
            />
          ))}
        </div>
      </Accordion>

      <Accordion id="align" label="Alignment" open={openAccordion === "align"} onToggle={toggle}>
        <div className="flex gap-2 pb-2">
          {ALIGN_OPTIONS.map(({ value, icon: Icon }) => (
            <button
              key={value}
              aria-label={value}
              onClick={() => editor?.chain().focus().setTextAlign(value).run()}
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                currentAlign === value ? "bg-active text-text" : "text-text-soft"
              }`}
            >
              <Icon size={16} strokeWidth={1.6} />
            </button>
          ))}
        </div>
      </Accordion>

      <Row label="Line Spacing">
        <Segmented
          value={lineSpacing}
          onChange={(v: LineSpacing) => setLineSpacing(v)}
          options={[
            { value: "compact", label: "Tight" },
            { value: "comfortable", label: "Normal" },
            { value: "spacious", label: "Loose" },
          ]}
        />
      </Row>
    </div>
  );
}

// The font list. Each name is set in its own typeface, but only once its row is near the visible part
// of the list: a browser downloads a font the first time something is drawn in it, so switching every
// name on together would fetch every font just to open this list. Rows further down switch on as they
// are scrolled towards, and the browser keeps what it has already fetched.
function FontList({ open, current, onPick }: { open: boolean; current: string; onPick: (id: string) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<Record<string, true>>({});

  // Watches the rows only while the Font section is open, so a closed panel never starts a download.
  useEffect(() => {
    const list = listRef.current;
    if (!open || !list || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries, obs) => {
        const ids: string[] = [];
        entries.forEach((entry) => {
          const id = (entry.target as HTMLElement).dataset.fontId;
          if (!entry.isIntersecting || !id) return;
          ids.push(id);
          obs.unobserve(entry.target);
        });
        if (ids.length === 0) return;
        setNear((prev) => {
          const fresh = ids.filter((id) => !prev[id]);
          if (fresh.length === 0) return prev;
          const next = { ...prev };
          fresh.forEach((id) => {
            next[id] = true;
          });
          return next;
        });
      },
      { root: list, rootMargin: "96px 0px" },
    );
    list.querySelectorAll("[data-font-id]").forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [open]);

  // No taller than the 140px the Accordion shows of what is inside it. A taller list had its last rows
  // below that edge, where they could never be scrolled into view.
  return (
    <div ref={listRef} className="max-h-[140px] overflow-y-auto overscroll-contain pb-2">
      {FONT_GROUPS.map((g) => (
        <div key={g.id}>
          <p className="px-2 pb-1 pt-3 text-[10px] uppercase tracking-[0.1em] text-text-soft">{g.label}</p>
          {FONTS.filter((f) => f.group === g.id).map((f) => (
            <button
              key={f.id}
              type="button"
              data-font-id={f.id}
              onClick={() => onPick(f.id)}
              className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm active:bg-active ${
                current === f.id ? "text-text" : "text-text-soft"
              }`}
            >
              <span style={near[f.id] ? { fontFamily: f.stack } : undefined}>{f.label}</span>
              {current === f.id && <Check size={14} strokeWidth={1.8} />}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-sm text-text">{label}</span>
      {children}
    </div>
  );
}
