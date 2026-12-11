import type { CSSProperties, ReactNode } from "react";
import { runsToText, type Block, type Run } from "@/lib/export/book";

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((run, i) => {
        if ("lineBreak" in run) return <br key={i} />;
        let node: ReactNode = run.text;
        if (run.marks.includes("code")) node = <code className="rounded bg-active px-1 text-[0.9em]">{node}</code>;
        if (run.marks.includes("bold")) node = <strong>{node}</strong>;
        if (run.marks.includes("italic")) node = <em>{node}</em>;
        if (run.marks.includes("underline")) node = <u>{node}</u>;
        if (run.marks.includes("strike")) node = <s>{node}</s>;
        return <span key={i}>{node}</span>;
      })}
    </>
  );
}

// A frozen chapter as a reader sees it: the saved blocks, drawn plainly.
export function BlockText({ blocks }: { blocks: Block[] }) {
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
        const body = <Runs runs={b.runs} />;
        switch (b.style) {
          case "h1":
            return (
              <h2 key={i} style={align} className="mb-4 mt-8 text-2xl">
                {body}
              </h2>
            );
          case "h2":
            return (
              <h3 key={i} style={align} className="mb-3 mt-6 text-xl">
                {body}
              </h3>
            );
          case "h3":
            return (
              <h4 key={i} style={align} className="mb-3 mt-5 text-lg">
                {body}
              </h4>
            );
          case "quote":
            return (
              <blockquote key={i} style={align} className="mb-4 border-l-2 border-divider pl-4 italic text-text-soft">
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
                <span className="min-w-0">{body}</span>
              </div>
            );
          default:
            return (
              <p key={i} style={align} className="mb-4">
                {body}
              </p>
            );
        }
      })}
    </div>
  );
}
