import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// The little picture that gives a flat Plotless screen some character: a line icon
// on a soft blob with a few doodles around it. Use it where a screen wants one moment
// of play (a pop-up, an empty state, the top of a page) and keep everything around
// it quiet. It is decoration only, hidden from screen readers, and every colour comes
// from CSS (the .pl-pic rules in app/globals.css), so it follows light and dark.
//
//   <Picture icon={Flame} />                          sits in the flow, 120px
//   <Picture icon={Flame} scene="sprigs" perch />     sits on the top edge of the card it is inside
//
// Every picture is alive but quiet: it moves slowly and only a little (the CSS says
// how), and for people who ask their phone for less motion it simply rests.
//
// A scene is the picture's look: its blob, what is drawn around it, and how it moves.
// Give each screen its own scene, so the app doesn't show the same picture twice in
// a row (the first one, "orbit", is what the pop-ups started with). A new screen that
// needs a different one adds a scene here and its rules next to .pl-pic in
// app/globals.css.
//
//   orbit      a dotted ring turning slowly, three things riding on it
//   sparks     short rays that twinkle, a plus and a ring        (New idea)
//   ripples    soft rings spreading out like water, a drop       (Delete this chapter)
//   confetti   little pieces drifting about                      (an earned medal)
//   sprigs     two small plants swaying, pollen floating         (the Consistency page)
//
// The size comes from the CSS variable --pic (120px by default) and the icon scales
// with it, so a screen that wants a smaller one sets it in its own CSS:
//   .my-card .pl-pic { --pic: 96px; }
export type PictureScene = "orbit" | "sparks" | "ripples" | "confetti" | "sprigs";

export function Picture({
  icon: Icon,
  scene = "orbit",
  perch = false,
  className,
}: {
  icon: LucideIcon;
  /** Which picture this is (see above). */
  scene?: PictureScene;
  /** Straddle the top edge of the nearest positioned parent (a card), centred. Taps pass through it. */
  perch?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`pl-pic pl-pic--${scene}${perch ? " pl-pic--perch" : ""}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" focusable="false">
        {AROUND[scene]}
        <path className="pl-pic-blob" d={BLOB[scene]} />
      </svg>
      <span className="pl-pic-icon">
        <Icon size="1em" strokeWidth={1.5} />
      </span>
    </span>
  );
}

// One doodle: the outer group pops in when the picture appears, the inner one carries
// the slow movement. `n` picks its timing in the CSS (so no two move in step), `loop`
// says how it moves ("move" drifts, "sprig" sways, "none" stays put).
function Doodle({
  kind,
  n,
  loop = "move",
  children,
}: {
  kind: string;
  n?: number;
  loop?: "move" | "sprig" | "none";
  children: ReactNode;
}) {
  return (
    <g className={`pl-pic-doodle pl-pic-doodle--${kind}${n ? ` pl-pic-n${n}` : ""}`}>
      <g className={loop === "none" ? undefined : loop === "sprig" ? `pl-pic-sprig${n === 6 ? " pl-pic-sprig--r" : ""}` : "pl-pic-move"}>
        {children}
      </g>
    </g>
  );
}

// The soft shape behind the icon, one per scene (roughly 70px across, centred).
const BLOB: Record<PictureScene, string> = {
  orbit:
    "M93.8 45.0C98.3 53.7 100.1 70.5 95.5 78.4C90.9 86.3 76.5 90.5 66.4 92.4C56.3 94.3 41.5 95.3 34.8 89.8C28.1 84.2 25.8 69.3 26.0 59.0C26.2 48.7 28.9 33.5 36.0 28.0C43.1 22.5 59.2 23.3 68.8 26.1C78.4 29.0 89.4 36.2 93.8 45.0Z",
  sparks:
    "M98.6 60.0C98.8 65.4 97.2 71.9 94.4 76.6C91.7 81.2 86.7 85.3 82.2 87.8C77.6 90.3 72.0 91.1 67.2 91.5C62.4 91.8 57.7 91.0 53.2 89.8C48.7 88.7 44.4 87.1 40.4 84.6C36.3 82.1 32.0 79.0 29.1 74.9C26.2 70.8 23.6 65.2 23.1 60.0C22.6 54.8 23.7 48.4 26.1 43.7C28.5 39.0 33.1 34.5 37.4 31.7C41.8 28.9 47.4 27.5 52.4 26.8C57.4 26.1 62.5 26.7 67.4 27.7C72.2 28.8 77.1 30.5 81.4 33.2C85.7 35.9 90.3 39.6 93.2 44.0C96.0 48.5 98.4 54.6 98.6 60.0Z",
  ripples:
    "M98.2 60.0C97.6 65.2 93.9 70.8 90.7 74.8C87.6 78.8 83.1 81.2 79.2 84.1C75.3 87.0 71.9 90.1 67.3 92.1C62.7 94.2 56.9 96.9 51.7 96.5C46.5 96.1 40.0 93.4 36.2 89.9C32.3 86.3 30.0 80.1 28.5 75.2C27.0 70.2 27.1 65.0 27.2 60.0C27.2 55.0 27.2 49.8 28.9 45.0C30.6 40.3 33.4 34.7 37.3 31.6C41.2 28.4 47.2 26.5 52.2 25.9C57.2 25.3 62.5 26.8 67.3 28.0C72.1 29.3 76.8 30.7 81.3 33.3C85.7 35.9 91.2 39.2 94.0 43.6C96.8 48.1 98.7 54.8 98.2 60.0Z",
  confetti:
    "M98.5 60.0C98.3 65.1 94.2 70.8 91.1 75.0C88.1 79.2 84.0 82.0 80.1 85.3C76.3 88.5 72.5 92.9 67.8 94.4C63.2 95.9 56.9 95.8 52.2 94.3C47.4 92.9 43.5 89.0 39.4 85.9C35.3 82.7 30.5 80.0 27.5 75.6C24.5 71.3 21.2 65.1 21.5 60.0C21.7 54.9 25.8 49.2 28.9 45.0C31.9 40.8 36.0 38.0 39.9 34.7C43.7 31.5 47.5 27.1 52.2 25.6C56.8 24.1 63.1 24.2 67.8 25.7C72.6 27.1 76.5 31.0 80.6 34.1C84.7 37.3 89.5 40.0 92.5 44.4C95.5 48.7 98.8 54.9 98.5 60.0Z",
  sprigs:
    "M96.1 60.0C95.5 65.1 92.7 70.5 89.7 74.3C86.8 78.1 82.2 80.9 78.3 83.0C74.4 85.1 70.3 86.0 66.1 86.9C62.0 87.8 58.0 88.5 53.6 88.2C49.1 88.0 44.0 87.6 39.6 85.6C35.2 83.5 30.0 80.1 27.0 75.9C24.1 71.6 21.8 65.4 21.6 60.0C21.5 54.6 23.5 48.3 26.2 43.7C29.0 39.2 33.7 35.2 38.0 32.5C42.4 29.7 47.6 28.1 52.5 27.2C57.4 26.2 62.6 26.0 67.6 26.8C72.5 27.6 78.0 29.2 82.3 32.0C86.6 34.9 91.1 39.3 93.4 43.9C95.7 48.6 96.7 54.9 96.1 60.0Z",
};

// What is drawn around the blob, one set per scene. Everything stays at least ~40px
// from the centre so the icon and blob are never crowded.
const AROUND: Record<PictureScene, ReactNode> = {
  orbit: (
    <g className="pl-pic-spin">
      <circle className="pl-pic-orbit" cx="60" cy="60" r="52" />
      <Doodle kind="ring" loop="none">
        <circle cx="15" cy="34" r="4.5" />
      </Doodle>
      <Doodle kind="dot" loop="none">
        <circle cx="103" cy="30" r="3" />
      </Doodle>
      <Doodle kind="square" loop="none">
        <rect x="96" y="89" width="8" height="8" rx="1.5" transform="rotate(18 100 93)" />
      </Doodle>
    </g>
  ),
  sparks: (
    <>
      <g className="pl-pic-twinkle">
        <path className="pl-pic-tick" d="M101.6 77.2L109.9 80.7M18.4 77.2L10.1 80.7M76.1 21.2L79.5 12.9" />
      </g>
      <g className="pl-pic-twinkle pl-pic-twinkle--b">
        <path className="pl-pic-tick" d="M43.9 98.8L40.5 107.1M18.4 42.8L10.1 39.3M101.6 42.8L109.9 39.3" />
      </g>
      <Doodle kind="plus" n={1}>
        <path d="M40.9 8.8v10M35.9 13.8h10" />
      </Doodle>
      <Doodle kind="ring" n={2}>
        <circle cx="79.9" cy="108" r="3.6" />
      </Doodle>
    </>
  ),
  ripples: (
    <>
      <circle className="pl-pic-ripple pl-pic-ripple--1" cx="60" cy="60" r="41" />
      <circle className="pl-pic-ripple pl-pic-ripple--2" cx="60" cy="60" r="49" />
      <circle className="pl-pic-ripple pl-pic-ripple--3" cx="60" cy="60" r="57" />
      <Doodle kind="dot" n={3}>
        <circle cx="20" cy="94" r="2.8" />
      </Doodle>
      <Doodle kind="drop" n={4}>
        <path d="M101 17C104.2 21.4 105.9 24.2 105.9 26.7A4.9 4.9 0 0 1 96.1 26.7C96.1 24.2 97.8 21.4 101 17Z" />
      </Doodle>
    </>
  ),
  confetti: (
    <>
      <Doodle kind="square" n={1}>
        <rect x="16.5" y="26.5" width="7" height="7" rx="1.2" transform="rotate(-20 20 30)" />
      </Doodle>
      <Doodle kind="tri" n={2}>
        <path d="M100 17l5 8.5h-10z" />
      </Doodle>
      <Doodle kind="dot" n={3}>
        <circle cx="108" cy="48" r="2.8" />
      </Doodle>
      <Doodle kind="ring" n={4}>
        <circle cx="11" cy="76" r="4" />
      </Doodle>
      <Doodle kind="wave" n={5}>
        <path d="M88 99q4-7 8 0t8 0" />
      </Doodle>
      <Doodle kind="plus" n={6}>
        <path d="M30 94v8M26 98h8" />
      </Doodle>
    </>
  ),
  sprigs: (
    <>
      <Doodle kind="sprig" loop="sprig">
        <path d="M20 108C18 100 15 94 13 84M16.5 96C10 96 6.5 91 6 86C12 86 16 90 16.5 96ZM14.5 90C21 90 25 85 25.5 80C19 80 15 84 14.5 90ZM13 84C9 79 9 74 12 70C16 74 16 79 13 84Z" />
      </Doodle>
      <Doodle kind="sprig" n={6} loop="sprig">
        <path d="M100 108C102 100 104 93 108 82M102.5 95C96 95 92.5 90 92 85C98 85 102 89 102.5 95ZM105 89C111.5 89 115 84 115.5 79C109 79 105.5 83 105 89ZM108 82C111 76 112 71 109 67C105 71 105 77 108 82Z" />
      </Doodle>
      <Doodle kind="dot" n={1}>
        <circle cx="34" cy="16" r="2.4" />
      </Doodle>
      <Doodle kind="dot" n={3}>
        <circle cx="90" cy="12" r="2" />
      </Doodle>
      <Doodle kind="dot" n={5}>
        <circle cx="108" cy="46" r="2.4" />
      </Doodle>
    </>
  ),
};
