"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { BLOCKS_CHANGED_EVENT, SAFETY_EVENT, type SafetyRequest } from "@/lib/safety";
import { ReportForm } from "@/components/safety/ReportForm";

type Step = "menu" | "report" | "block" | "done";

const HEADINGS: Record<Step, string> = {
  menu: "REPORT OR BLOCK",
  report: "REPORT",
  block: "BLOCK",
  done: "DONE",
};

// Same idea as the idea-capture sheet: fixed elements sit on the layout
// viewport, which the on-screen keyboard covers, so the sheet is lifted by
// however much of the screen the keyboard takes.
function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      setInset(vv.scale <= 1.05 && covered > 100 ? Math.round(covered) : 0);
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return inset;
}

function MenuRow({ title, hint, onClick }: { title: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full flex-col items-start px-4 py-3 text-left first:rounded-t-2xl last:rounded-b-2xl [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider active:bg-active"
    >
      <span className="text-[15px] text-text">{title}</span>
      <span className="mt-0.5 text-sm text-text-soft">{hint}</span>
    </button>
  );
}

/**
 * The Report / Block sheet. Mounted once in the root layout; any screen opens
 * it with openSafety() from lib/safety.ts.
 */
export function SafetyHost() {
  const pathname = usePathname() ?? "";
  const keyboard = useKeyboardInset();

  const [request, setRequest] = useState<SafetyRequest | null>(null);
  const [step, setStep] = useState<Step>("menu");
  const [doneText, setDoneText] = useState("");
  const [didBlock, setDidBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const next = (e as CustomEvent<SafetyRequest>).detail;
      setRequest(next);
      // Blocking isn't offered for everyone (never for an Anonymous Writer),
      // so with nothing to choose between, go straight to the report.
      setStep(next.blockUserId ? "menu" : "report");
      setDidBlock(false);
      setBusy(false);
      setError(null);
    };
    window.addEventListener(SAFETY_EVENT, onOpen);
    return () => window.removeEventListener(SAFETY_EVENT, onOpen);
  }, []);

  // Moving to another screen closes the sheet.
  useEffect(() => setRequest(null), [pathname]);

  function close() {
    if (busy) return;
    if (didBlock) request?.onBlocked?.();
    setRequest(null);
  }

  // The Escape handler below is attached once per open sheet, so it reads the
  // latest close() through a ref.
  const closeRef = useRef(close);
  closeRef.current = close;
  const open = request !== null;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function block() {
    if (!request?.blockUserId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.post("/api/blocks", { userId: request.blockUserId });
      window.dispatchEvent(new Event(BLOCKS_CHANGED_EVENT));
      setDidBlock(true);
      setDoneText("Blocked. You can undo this any time in Settings → Blocked writers.");
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't block that writer. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!request) return null;

  const canGoBack = !!request.blockUserId && (step === "report" || step === "block");

  return (
    <>
      <style>{`@keyframes safety-fade-in { from { opacity: 0; } to { opacity: 1; } } @keyframes safety-sheet-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }`}</style>
      <div
        onClick={close}
        className="fixed inset-0 z-[55] bg-overlay"
        style={{ animation: "safety-fade-in 180ms ease" }}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Report or block"
        style={{
          bottom: keyboard,
          maxHeight: `calc(100dvh - ${keyboard}px - 16px)`,
          paddingBottom: keyboard ? 16 : "calc(env(safe-area-inset-bottom) + 16px)",
          animation: "safety-sheet-in 180ms cubic-bezier(.32,.72,0,1)",
        }}
        className="fixed inset-x-0 z-[60] overflow-y-auto rounded-t-sheet bg-paper px-5 pt-3 shadow-[0_-10px_30px_rgba(0,0,0,0.14)]"
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {canGoBack && (
              <button
                type="button"
                onClick={() => {
                  setStep("menu");
                  setError(null);
                }}
                aria-label="Back"
                className="-ml-2 rounded-lg p-2 text-text-soft active:bg-active"
              >
                <ChevronLeft size={18} strokeWidth={1.6} />
              </button>
            )}
            <span className="text-xs font-bold tracking-[0.16em] text-text">{HEADINGS[step]}</span>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="-mr-2 rounded-lg p-2 text-text-soft active:bg-active">
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>

        {step !== "done" && <p className="mb-3 break-words font-serif text-xl text-text">{request.label}</p>}

        {step === "menu" && (
          <div className="rounded-2xl bg-surface">
            <MenuRow title="Report" hint="Tell Plotless what is wrong. Nobody is told who sent the report." onClick={() => setStep("report")} />
            <MenuRow
              title="Block"
              hint="You won't see each other in Find Writers or on profiles. Stories you already share stay as they are."
              onClick={() => setStep("block")}
            />
          </div>
        )}

        {step === "report" && (
          <ReportForm
            target={request.report}
            onSent={() => {
              setDoneText("Thanks, we'll take a look. Nobody is told who sent this report.");
              setStep("done");
            }}
          />
        )}

        {step === "block" && (
          <div>
            <p className="text-sm text-text-soft">
              You won&rsquo;t see each other in Find Writers or on profiles, and requests from them won&rsquo;t reach you. Stories you already
              share stay as they are. They aren&rsquo;t notified, and you can undo this in Settings.
            </p>
            {error && <p className="mt-2 text-sm text-text-soft">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep("menu");
                  setError(null);
                }}
                className="flex-1 rounded-xl bg-active py-2.5 text-sm text-text"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={block}
                disabled={busy}
                className="flex-1 rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-60"
              >
                {busy ? "Blocking…" : "Block"}
              </button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div>
            <p className="text-sm text-text-soft">{doneText}</p>
            <button
              type="button"
              onClick={close}
              className="mt-4 flex w-full items-center justify-center rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </>
  );
}
