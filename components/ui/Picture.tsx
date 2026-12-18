import type { LucideIcon } from "lucide-react";

// The little picture that gives a flat Plotless screen some character: a line icon
// on a soft blob, with a faint dotted orbit and three doodles around it. Use it
// where a screen wants one moment of play (a pop-up, an empty state, the top of a
// page) and keep everything around it quiet. It is decoration only, hidden from
// screen readers, and every colour comes from CSS (the .pl-pic rules in
// app/globals.css), so it follows light and dark.
//
//   <Picture icon={Flame} />                 sits in the flow, 120px
//   <Picture icon={Flame} perch />           sits on the top edge of the card it is inside
//
// The size comes from the CSS variable --pic (120px by default) and the icon scales
// with it, so a screen that wants a smaller one sets it in its own CSS:
//   .my-card .pl-pic { --pic: 96px; }
export function Picture({
  icon: Icon,
  perch = false,
  className,
}: {
  icon: LucideIcon;
  /** Straddle the top edge of the nearest positioned parent (a card), centred. Taps pass through it. */
  perch?: boolean;
  className?: string;
}) {
  return (
    <span className={`pl-pic${perch ? " pl-pic--perch" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" focusable="false">
        <circle className="pl-pic-orbit" cx="60" cy="60" r="52" />
        <path
          className="pl-pic-blob"
          d="M93.8 45.0C98.3 53.7 100.1 70.5 95.5 78.4C90.9 86.3 76.5 90.5 66.4 92.4C56.3 94.3 41.5 95.3 34.8 89.8C28.1 84.2 25.8 69.3 26.0 59.0C26.2 48.7 28.9 33.5 36.0 28.0C43.1 22.5 59.2 23.3 68.8 26.1C78.4 29.0 89.4 36.2 93.8 45.0Z"
        />
        <g className="pl-pic-doodle pl-pic-doodle--ring">
          <circle cx="15" cy="34" r="4.5" />
        </g>
        <g className="pl-pic-doodle pl-pic-doodle--dot">
          <circle cx="103" cy="30" r="3" />
        </g>
        <g className="pl-pic-doodle pl-pic-doodle--square">
          <rect x="96" y="89" width="8" height="8" rx="1.5" transform="rotate(18 100 93)" />
        </g>
      </svg>
      <span className="pl-pic-icon">
        <Icon size="1em" strokeWidth={1.5} />
      </span>
    </span>
  );
}
