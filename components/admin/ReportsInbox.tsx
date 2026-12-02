"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { reasonLabel } from "@/lib/report-reasons";

type Report = {
  id: string;
  targetType: "user" | "story" | "request";
  reason: string;
  details: string | null;
  snapshot: string | null;
  status: "open" | "resolved";
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: { penName: string };
  targetUser: { id: string; penName: string; email: string; suspendedAt: string | null } | null;
  targetProject: { id: string; title: string; moderationHidden: boolean } | null;
};

type Tab = "open" | "resolved";
type Action = "dismiss" | "suspend" | "unsuspend" | "hide_story" | "unhide_story";

const KIND: Record<Report["targetType"], string> = { user: "A writer", story: "A story", request: "A request" };
const PRIMARY = "rounded-xl bg-strong px-4 py-2 text-sm font-semibold text-on-strong disabled:opacity-60";
const SECONDARY = "rounded-xl bg-active px-4 py-2 text-sm text-text disabled:opacity-60";

function Chip({ children }: { children: string }) {
  return <span className="ml-2 rounded-md bg-active px-1.5 py-0.5 text-xs text-text-soft">{children}</span>;
}

/** The moderation inbox: read a report, then dismiss it, suspend the writer or hide the story. */
export function ReportsInbox() {
  const [tab, setTab] = useState<Tab>("open");
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; action: "suspend" | "hide_story" } | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .get<{ reports: Report[] }>(`/api/admin/reports${tab === "resolved" ? "?status=resolved" : ""}`)
      .then((r) => setReports(r.reports))
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load the reports."));
  }, [tab]);

  useEffect(() => {
    setReports(null);
    setConfirm(null);
    load();
  }, [load]);

  async function act(id: string, action: Action) {
    setBusy(id);
    setError(null);
    try {
      await api.post(`/api/admin/reports/${id}`, { action });
      setConfirm(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const isOpen = tab === "open";

  function renderCard(r: Report) {
    const user = r.targetUser;
    const project = r.targetProject;
    const asking = confirm?.id === r.id ? confirm.action : null;
    const working = busy === r.id;

    return (
      <article key={r.id} className="rounded-2xl bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[15px] font-medium text-text">{reasonLabel(r.reason)}</p>
          <span className="shrink-0 text-xs text-text-soft">{timeAgo(r.createdAt)}</span>
        </div>
        <p className="mt-0.5 text-sm text-text-soft">
          {KIND[r.targetType]}, reported by {r.reporter.penName}
        </p>

        <div className="mt-3 space-y-1 text-sm text-text">
          {user && (
            <p className="break-words">
              Writer: {user.penName} <span className="text-text-soft">({user.email})</span>
              {user.suspendedAt && <Chip>Suspended</Chip>}
            </p>
          )}
          {project && (
            <p className="break-words">
              {r.targetType === "story" ? "Story" : "In story"}: {project.title}
              {project.moderationHidden && <Chip>Hidden</Chip>}
            </p>
          )}
        </div>

        {r.snapshot && (
          <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-active px-3 py-2 text-sm text-text">{r.snapshot}</p>
        )}
        {r.details && <p className="mt-2 break-words text-sm text-text-soft">&ldquo;{r.details}&rdquo;</p>}
        {!isOpen && (
          <p className="mt-2 text-xs text-text-soft">
            Resolved{r.resolvedAt ? ` ${timeAgo(r.resolvedAt)}` : ""}
            {r.resolution ? `: ${r.resolution}` : ""}
          </p>
        )}

        {asking ? (
          <div className="mt-4">
            <p className="text-sm text-text">
              {asking === "suspend"
                ? `Suspend ${user?.penName}? They'll be signed out and can't sign in until you lift it. Every open report about them closes.`
                : `Hide “${project?.title}” from Find Stories and previews? Its owner and collaborators keep their access.`}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" className={SECONDARY} disabled={working} onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button type="button" className={PRIMARY} disabled={working} onClick={() => act(r.id, asking)}>
                {working ? "Working…" : asking === "suspend" ? "Suspend" : "Hide"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {isOpen && (
              <button type="button" className={SECONDARY} disabled={working} onClick={() => act(r.id, "dismiss")}>
                Dismiss
              </button>
            )}
            {isOpen && user && !user.suspendedAt && (
              <button type="button" className={PRIMARY} onClick={() => setConfirm({ id: r.id, action: "suspend" })}>
                Suspend writer
              </button>
            )}
            {user?.suspendedAt && (
              <button type="button" className={SECONDARY} disabled={working} onClick={() => act(r.id, "unsuspend")}>
                Lift suspension
              </button>
            )}
            {isOpen && r.targetType === "story" && project && !project.moderationHidden && (
              <button type="button" className={PRIMARY} onClick={() => setConfirm({ id: r.id, action: "hide_story" })}>
                Hide story
              </button>
            )}
            {r.targetType === "story" && project?.moderationHidden && (
              <button type="button" className={SECONDARY} disabled={working} onClick={() => act(r.id, "unhide_story")}>
                Show story again
              </button>
            )}
          </div>
        )}
      </article>
    );
  }

  return (
    <div className="min-h-dvh bg-paper text-text">
      <div className="mx-auto max-w-lg px-5 pb-16 pt-[max(env(safe-area-inset-top),16px)]">
        <header className="mb-4 flex items-center gap-1">
          <Link href="/dashboard" aria-label="Back to the dashboard" className="-ml-2 rounded-lg p-2 text-text-soft active:bg-active">
            <ChevronLeft size={20} strokeWidth={1.6} />
          </Link>
          <span className="text-xs font-bold tracking-[0.16em]">REPORTS</span>
        </header>

        <div role="tablist" className="mb-4 flex gap-5 border-b border-divider text-sm">
          {(["open", "resolved"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 pb-2 capitalize ${tab === t ? "border-strong text-text" : "border-transparent text-text-soft"}`}
            >
              {t}
              {t === "open" && tab === "open" && reports ? ` (${reports.length})` : ""}
            </button>
          ))}
        </div>

        {error && <p className="mb-3 text-sm text-text-soft">{error}</p>}
        {reports === null ? (
          !error && <p className="text-sm text-text-soft">Loading…</p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-text-soft">{isOpen ? "No open reports." : "Nothing resolved yet."}</p>
        ) : (
          <div className="space-y-3">{reports.map(renderCard)}</div>
        )}
      </div>
    </div>
  );
}
