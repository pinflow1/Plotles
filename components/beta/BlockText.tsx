import type { CSSProperties, ReactNode } from "react";
import { runsToText, type Block, type Run } from "@/lib/export/book";

// A passage a reader commented on: offsets into one block's text.
export type Highlight = { blockIndex: number; start: number; end: number };

type TextRun = Extract<Run, { text: string }>;

function styled(text: string, marks: TextRun["marks"], lit: boolean): ReactNode {
  let node: ReactNode = text;
  if (marks.includes("code")) node = <code className="rounded bg-active px-1 text-[0.9em]">{node}</code>;
  if (marks.includes("bold")) node = <strong>{node}</strong>;
  if (marks.includes("italic")) node = <em>{node}</em>;
  if (marks.includes("underline")) node = <u>{node}</u>;
  if (marks.includes("strike")) node = <s>{node}</s>;
  if (lit) {
    node = <mark className="rounded-sm bg-active text-text underline decoration-text-soft/60 underline-offset-2">{node}</mark>;
  }
  return node;
}

// Offsets count the characters of the text runs only (a line break counts as
// nothing), which is what selecting text in the page measures.
function Runs({ runs, ranges }: { runs: Run[]; ranges: [number, number][] }) {
  let pos = 0;
  const out: ReactNode[] = [];
  runs.forEach((run, i) => {
    if ("lineBreak" in run) {
      out.push(<br key={`b${i}`} />);
      return;
    }
    const from = pos;
    const to = from + run.text.length;
    pos = to;
    // Cut this run wherever a highlight starts or ends inside it.
    const cuts = new Set<number>([0, run.text.length]);
    for (const [s, e] of ranges) {
      for (const edge of [s, e]) if (edge > from && edge < to) cuts.add(edge - from);
    }
    const points = Array.from(cuts).sort((a, b) => a - b);
    for (let k = 0; k < points.length - 1; k++) {
      const piece = run.text.slice(points[k], points[k + 1]);
      if (!piece) continue;
      const at = from + points[k];
      const lit = ranges.some(([s, e]) => at >= s && at < e);
      out.push(<span key={`${i}-${k}`}>{styled(piece, run.marks, lit)}</span>);
    }
  });
  return <>{out}</>;
}

// A frozen chapter as a reader sees it: the saved blocks, drawn plainly. Each
// text block carries its index (data-block) so a selection can be turned into
// an anchor for a comment.
export function BlockText({ blocks, highlights = [] }: { blocks: Block[]; highlights?: Highlight[] }) {
  return (
    <div className="font-serif text-[17px] leading-[1.75] text-text">
      {blocks.map((b, i) => {
        if (b.kind === "rule") {
          return (
            <div key={i} className="my-6 text-center text-text-soft">
              * * *
            </div>
          );
        }
        if (runsToText(b.runs).trim() === "") return <div key={i} className="h-3" />;

        const align: CSSProperties = { textAlign: b.align ?? undefined };
        const ranges = highlights.filter((h) => h.blockIndex === i).map((h): [number, number] => [h.start, h.end]);
        const body = <Runs runs={b.runs} ranges={ranges} />;
        switch (b.style) {
          case "h1":
            return (
              <h2 key={i} data-block={i} style={align} className="mb-4 mt-8 text-2xl">
                {body}
              </h2>
            );
          case "h2":
            return (
              <h3 key={i} data-block={i} style={align} className="mb-3 mt-6 text-xl">
                {body}
              </h3>
            );
          case "h3":
            return (
              <h4 key={i} data-block={i} style={align} className="mb-3 mt-5 text-lg">
                {body}
              </h4>
            );
          case "quote":
            return (
              <blockquote key={i} data-block={i} style={align} className="mb-4 border-l-2 border-divider pl-4 italic text-text-soft">
                {body}
              </blockquote>
            );
          case "code":
            return (
              <pre key={i} className="mb-4 whitespace-pre-wrap rounded-lg bg-surface p-3 font-mono text-sm">
                {runsToText(b.runs)}
              </pre>
            );
          case "bullet":
          case "number":
            return (
              <div key={i} className="mb-1.5 flex gap-2" style={{ paddingLeft: `${Math.max(0, b.depth - 1) * 1.25}rem` }}>
                <span className="shrink-0 text-text-soft">{b.style === "bullet" ? "•" : `${b.number ?? 1}.`}</span>
                <span data-block={i} className="min-w-0">
                  {body}
                </span>
              </div>
            );
          default:
            return (
              <p key={i} data-block={i} style={align} className="mb-4">
                {body}
              </p>
            );
        }
      })}
    </div>
  );
}
