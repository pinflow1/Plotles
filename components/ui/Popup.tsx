"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { useKeyboardInset } from "@/lib/use-keyboard-inset";
import { Picture, type PictureScene } from "@/components/ui/Picture";

// The one pop-up in Plotless: a flat, light card with a small doodle-style
// picture (components/ui/Picture.tsx) sitting on its top edge, a title, a quiet
// line of text, whatever the pop-up needs in the middle (a text box, say) and
// pill buttons. The look lives in app/globals.css under "Flat style" and "Popups"
// (the .pl-pic-* and .pl-pop-* rules) so light and dark both follow the theme.
//
//   <Popup open={open} onClose={close} icon={Lightbulb} title="New idea" actions={<>…</>}>
//     …anything that belongs in the middle…
//   </Popup>

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

type PopupProps = {
  open: boolean;
  /** Called by a tap on the dimmed backdrop and by Escape. Buttons call their own handlers. */
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** The line icon in the picture on the card's top edge. */
  icon: LucideIcon;
  /** Which picture it sits in (see Picture.tsx). Give each pop-up its own, so two pop-ups in a row don't look alike. */
  scene?: PictureScene;
  /** "bottom" rests above the on-screen keyboard (use it when there is a text box);
   *  "center" suits a plain yes-or-no question. */
  placement?: "bottom" | "center";
  /** For a pop-up that goes through steps (menu, form, done) without closing in between: change this when the step
   *  changes. If the change removed whatever had focus, focus moves back into the card, so the keyboard and screen
   *  readers aren't left on the page behind it. */
  focusKey?: string | number;
  /** Whatever belongs between the description and the buttons. */
  children?: ReactNode;
  /** The pill buttons — <PopupButton>s. */
  actions: ReactNode;
};

export function Popup(props: PopupProps) {
  // Nothing is mounted while closed, and nothing touches `document` until it opens.
  // It renders into <body> because a pop-up opened from inside the writing-controls
  // sheet would otherwise be positioned against that sheet (it is moved with a
  // transform, which turns a "fixed" child into one that follows the sheet).
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<PopupCard {...props} />, document.body);
}

function PopupCard({ onClose, title, description, icon: Icon, scene, placement = "bottom", focusKey, children, actions }: PopupProps) {
  const keyboard = useKeyboardInset();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const descId = useId();
  // Where focus was before the pop-up opened, so closing can hand it back. Taken
  // during the first render: a text box's autoFocus moves focus as soon as the
  // card is mounted, before any effect runs.
  const [returnTo] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  // The listeners below are attached once per opening, so they read the latest
  // onClose through a ref.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Where focus goes. On opening: a text box with autoFocus has already taken it;
  // otherwise the button marked data-autofocus (the safe choice), otherwise the card
  // itself. A pop-up that changes step (see focusKey) runs this again, because the
  // change may have replaced whatever had focus; if focus is still inside, it stays.
  useEffect(() => {
    const card = cardRef.current;
    if (card && !card.contains(document.activeElement)) {
      (card.querySelector<HTMLElement>("[data-autofocus]") ?? card).focus({ preventScroll: true });
    }
  }, [focusKey]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing) {
        closeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      // Keep Tab inside the card, as aria-modal promises.
      const items = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!card.contains(active) || (e.shiftKey && (active === first || active === card))) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      returnTo?.focus({ preventScroll: true });
    };
  }, [returnTo]);

  return (
    <div className="pl-pop-root">
      <div className="pl-pop-backdrop" onClick={() => closeRef.current()} aria-hidden="true" />
      <div
        className="pl-pop-wrap"
        data-placement={placement}
        // With the keyboard up the card rides on top of it; otherwise it clears the home bar.
        style={{ paddingBottom: keyboard ? keyboard + 12 : "max(12px, env(safe-area-inset-bottom))" }}
      >
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          className="pl-pop-card"
        >
          <Picture icon={Icon} scene={scene} perch />
          <div className="pl-pop-body">
            <h2 id={titleId} className="pl-pop-title">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="pl-pop-desc">
                {description}
              </p>
            ) : null}
            {children ? <div className="pl-pop-content">{children}</div> : null}
            <div className="pl-pop-actions">{actions}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A pill button for a pop-up's action row. "primary" is the solid one; give it the action the pop-up is about. */
export function PopupButton({
  variant = "primary",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  return <button type="button" {...rest} className={`pl-btn pl-btn--${variant} pl-pop-btn${className ? ` ${className}` : ""}`} />;
}
