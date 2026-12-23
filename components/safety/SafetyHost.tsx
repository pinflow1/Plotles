"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Check, Flag, UserX } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import type { ReportReason } from "@/lib/report-reasons";
import { BLOCKS_CHANGED_EVENT, SAFETY_EVENT, type SafetyRequest } from "@/lib/safety";
import { Popup, PopupButton } from "@/components/ui/Popup";
import { ReportForm } from "@/components/safety/ReportForm";

type Step = "menu" | "report" | "block" | "done";

function MenuRow({ title, hint, onClick }: { title: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="pl-pop-row">
      <span className="pl-pop-row-text">
        <span className="pl-pop-row-title">{title}</span>
        <span className="pl-pop-row-hint">{hint}</span>
      </span>
    </button>
  );
}

/**
 * The Report / Block pop-up. Mounted once in the root layout; any screen opens
 * it with openSafety() from lib/safety.ts.
 *
 * It is one pop-up that changes what it says as the person goes through it
 * (menu, then report or block, then done), so the card doesn't vanish and come
 * back between steps.
 */
export function SafetyHost() {
  const pathname = usePathname() ?? "";

  const [request, setRequest] = useState<SafetyRequest | null>(null);
  const [step, setStep] = useState<Step>("menu");
  const [didBlock, setDidBlock] = useState(false);
  const [finished, setFinished] = useState<"blocked" | "reported">("reported");
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [blocking, setBlocking] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Counts openings and closings. An answer from the server that arrives after the
  // pop-up was closed, or opened again for someone else, must not change what is on screen.
  const session = useRef(0);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const next = (e as CustomEvent<SafetyRequest>).detail;
      session.current += 1;
      setRequest(next);
      // Blocking isn't offered for everyone (never for an Anonymous Writer),
      // so with nothing to choose between, go straight to the report.
      setStep(next.blockUserId ? "menu" : "report");
      setDidBlock(false);
      setReason(null);
      setDetails("");
      setBlocking(false);
      setSending(false);
      setError(null);
    };
    window.addEventListener(SAFETY_EVENT, onOpen);
    return () => window.removeEventListener(SAFETY_EVENT, onOpen);
  }, []);

  // Moving to another screen closes the pop-up.
  useEffect(() => {
    session.current += 1;
    setRequest(null);
  }, [pathname]);

  function close() {
    if (blocking) return;
    if (didBlock) request?.onBlocked?.();
    session.current += 1;
    setRequest(null);
  }

  function goTo(next: Step) {
    setError(null);
    setStep(next);
  }

  async function block() {
    if (!request?.blockUserId || blocking) return;
    const mine = session.current;
    setBlocking(true);
    setError(null);
    try {
      await api.post("/api/blocks", { userId: request.blockUserId });
      window.dispatchEvent(new Event(BLOCKS_CHANGED_EVENT));
      if (session.current !== mine) return;
      setDidBlock(true);
      setFinished("blocked");
      setStep("done");
    } catch (err) {
      if (session.current !== mine) return;
      // A message from the server is shown as it is; anything else means the request never got there.
      setError(err instanceof ApiError ? err.message : "Couldn’t reach Plotless. Check your connection and try again.");
    } finally {
      if (session.current === mine) setBlocking(false);
    }
  }

  async function send() {
    if (!request || !reason || sending) return;
    const mine = session.current;
    setSending(true);
    setError(null);
    try {
      await api.post("/api/reports", { ...request.report, reason, details: details.trim() || undefined });
      if (session.current !== mine) return;
      setFinished("reported");
      setStep("done");
    } catch (err) {
      if (session.current !== mine) return;
      setError(err instanceof ApiError ? err.message : "Couldn’t reach Plotless. Your report is still here, so try again.");
    } finally {
      if (session.current === mine) setSending(false);
    }
  }

  if (!request) return null;

  // An Anonymous Writer can be reported but not blocked, so there is no menu to go back to.
  const hasMenu = !!request.blockUserId;
  const back = hasMenu ? "Back" : "Cancel";

  let icon = Flag;
  let title: string;
  let description: ReactNode;
  let content: ReactNode = null;
  let actions: ReactNode;

  if (step === "menu") {
    title = "Report or block";
    description = <>About &ldquo;{request.label}&rdquo;</>;
    content = (
      <div className="pl-pop-rows">
        <MenuRow title="Report" hint="Tell Plotless what is wrong. Nobody is told who sent the report." onClick={() => goTo("report")} />
        <MenuRow
          title="Block"
          hint="You won’t see each other in Find Writers or on profiles. Stories you already share stay as they are."
          onClick={() => goTo("block")}
        />
      </div>
    );
    actions = (
      <PopupButton variant="secondary" onClick={close}>
        Close
      </PopupButton>
    );
  } else if (step === "report") {
    title = "Report";
    description = <>What&rsquo;s wrong with &ldquo;{request.label}&rdquo;? Nobody is told who sent the report.</>;
    content = <ReportForm reason={reason} details={details} error={error} onReason={setReason} onDetails={setDetails} />;
    actions = (
      <>
        <PopupButton variant="secondary" disabled={sending} onClick={hasMenu ? () => goTo("menu") : close}>
          {back}
        </PopupButton>
        <PopupButton disabled={!reason || sending} onClick={send}>
          {sending ? "Sending…" : "Send report"}
        </PopupButton>
      </>
    );
  } else if (step === "block") {
    icon = UserX;
    title = "Block this writer?";
    description = "You won’t see each other in Find Writers or on profiles, and requests from them won’t reach you.";
    content = (
      <>
        <p className="pl-pop-aside">Stories you already share stay as they are. They aren&rsquo;t told, and you can undo this any time in Settings.</p>
        {error ? (
          <p role="alert" className="pl-pop-note">
            {error}
          </p>
        ) : null}
      </>
    );
    actions = (
      <>
        <PopupButton variant="secondary" disabled={blocking} onClick={() => goTo("menu")}>
          Back
        </PopupButton>
        <PopupButton disabled={blocking} onClick={block}>
          {blocking ? "Blocking…" : "Block"}
        </PopupButton>
      </>
    );
  } else {
    icon = Check;
    title = finished === "blocked" ? "Writer blocked" : "Report sent";
    description =
      finished === "blocked"
        ? "You can undo this any time in Settings → Blocked writers."
        : "Thanks, we’ll take a look. Nobody is told who sent this report.";
    actions = <PopupButton onClick={close}>Done</PopupButton>;
  }

  return (
    <Popup open onClose={close} icon={icon} scene="orbit" title={title} description={description} focusKey={step} actions={actions}>
      {content}
    </Popup>
  );
}
