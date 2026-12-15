"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { useKeyboardInset } from "@/lib/use-keyboard-inset";

// The one pop-up in Plotless: a flat, light card with a small doodle-style
// picture (a line icon on a soft blob) sitting on its top edge, a title, a quiet
// line of text, whatever the pop-up needs in the middle (a text box, say) and
// pill buttons. The look lives in app/globals.css under "Popups" (the .pl-pop-*
// rules) so light and dark both follow the theme.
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
  /** "bottom" rests above the on-screen keyboard (use it when there is a text box);
   *  "center" suits a plain yes-or-no question. */
  placement?: "bottom" | "center";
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

function PopupCard({ onClose, title, description, icon: Icon, placement = "bottom", children, actions }: PopupProps) {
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

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    // Put focus inside. A text box with autoFocus has already taken it; otherwise
    // the button marked data-autofocus (the safe choice), otherwise the card itself.
    if (!card.contains(document.activeElement)) {
      (card.querySelector<HTMLElement>("[data-autofocus]") ?? card).focus({ preventScroll: true });
    }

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
          <PopupArt Icon={Icon} />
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

// The little picture on the card's top edge: the icon on a soft blob, with a faint
// dotted orbit and three doodles around it. Decorative only (hidden from screen
// readers); every colour comes from CSS, so it follows light and dark.
function PopupArt({ Icon }: { Icon: LucideIcon }) {
  return (
    <span className="pl-pop-art" aria-hidden="true">
      <svg viewBox="0 0 120 120" focusable="false">
        <circle className="pl-pop-orbit" cx="60" cy="60" r="52" />
        <path
          className="pl-pop-blob"
          d="M93.8 45.0C98.3 53.7 100.1 70.5 95.5 78.4C90.9 86.3 76.5 90.5 66.4 92.4C56.3 94.3 41.5 95.3 34.8 89.8C28.1 84.2 25.8 69.3 26.0 59.0C26.2 48.7 28.9 33.5 36.0 28.0C43.1 22.5 59.2 23.3 68.8 26.1C78.4 29.0 89.4 36.2 93.8 45.0Z"
        />
        <g className="pl-pop-doodle pl-pop-doodle--ring">
          <circle cx="15" cy="34" r="4.5" />
        </g>
        <g className="pl-pop-doodle pl-pop-doodle--dot">
          <circle cx="103" cy="30" r="3" />
        </g>
        <g className="pl-pop-doodle pl-pop-doodle--square">
          <rect x="96" y="89" width="8" height="8" rx="1.5" transform="rotate(18 100 93)" />
        </g>
      </svg>
      <span className="pl-pop-icon">
        <Icon size={32} strokeWidth={1.5} />
      </span>
    </span>
  );
}

/** A pill button for a pop-up's action row. "primary" is the solid one; give it the action the pop-up is about. */
export function PopupButton({
  variant = "primary",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  return <button type="button" {...rest} className={`pl-pop-btn pl-pop-btn--${variant}${className ? ` ${className}` : ""}`} />;
}
