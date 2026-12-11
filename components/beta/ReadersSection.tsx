"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import { BETA_READERS_MAX, type BetaReaderOut, type BetaReaderStatus } from "@/lib/beta-types";
import { Avatar } from "@/components/ui/Avatar";

type Writer = { id: string; penName: string; avatarUrl: string | null };

const STATUS_TEXT: Record<BetaReaderStatus, string> = {
  link: "Private link, not used yet",
  invited: "Invited",
  active: "Reading",
  declined: "Declined",
  revoked: "Access ended",
};

function actionLabel(r: BetaReaderOut, confirming: boolean): string {
  if (r.status === "link") return "Cancel link";
  if (r.status === "invited") return "Take back";
  if (r.status === "active") return confirming ? "Tap again to end" : "End access";
  return "Remove";
}

// Who can read the story: invite a writer by name, or make a private link that
// one person can use. Readers are not collaborators and never edit.
export function ReadersSection({
  projectId,
  readers,
  onChange,
}: {
  projectId: string;
  readers: BetaReaderOut[];
  onChange: () => void;
}) {
  const [origin, setOrigin] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Writer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const { users } = await api.get<{ users: Writer[] }>(`/api/users/search?q=${encodeURIComponent(query.trim())}`);
        setResults(users);
      } catch {
        setResults([]);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  async function add(body: { userId: string } | { link: true }, key: string) {
    setBusy(key);
    setError(null);
    try {
      await api.post(`/api/projects/${projectId}/beta/readers`, body);
      setQuery("");
      setResults([]);
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not do that.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(r: BetaReaderOut) {
    if (r.status === "active" && confirmId !== r.id) {
      setConfirmId(r.id); // first tap asks, second tap ends their access
      return;
    }
    setConfirmId(null);
    setBusy(r.id);
    setError(null);
    try {
      await api.delete(`/api/projects/${projectId}/beta/readers/${r.id}`);
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not do that.");
    } finally {
      setBusy(null);
    }
  }

  async function copy(r: BetaReaderOut) {
    try {
      await navigator.clipboard.writeText(`${origin}/beta/join/${r.token}`);
      setCopied(r.id);
      setTimeout(() => setCopied((c) => (c === r.id ? null : c)), 2000);
    } catch {
      // The address is shown under the button, to copy by hand.
    }
  }

  const live = readers.filter((r) => r.status === "link" || r.status === "invited" || r.status === "active").length;

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between px-1">
        <span className="text-xs uppercase tracking-[0.08em] text-text-soft">Readers</span>
        <span className="text-xs text-text-soft">
          {live} of {BETA_READERS_MAX}
        </span>
      </div>

      <div className="mb-3 rounded-2xl bg-surface p-4">
        <div className="relative">
          <Search size={15} strokeWidth={1.8} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-soft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Invite a writer by pen name"
            className="w-full rounded-xl border border-divider bg-transparent py-2.5 pl-9 pr-3 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text"
          />
        </div>
        {results.length > 0 && (
          <div className="mt-2 space-y-1">
            {results.map((w) => (
              <div key={w.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                <Avatar name={w.penName} />
                <span className="min-w-0 flex-1 truncate text-[15px] text-text">{w.penName}</span>
                <button
                  onClick={() => add({ userId: w.id }, w.id)}
                  disabled={busy === w.id}
                  className="shrink-0 rounded-lg bg-strong px-3 py-1.5 text-xs font-semibold text-on-strong disabled:opacity-60"
                >
                  {busy === w.id ? "Inviting…" : "Invite"}
                </button>
              </div>
            ))}
          </div>
        )}
        <button
          onClick={() => add({ link: true }, "link")}
          disabled={busy === "link"}
          className="mt-3 w-full rounded-xl bg-active py-2.5 text-sm font-medium text-text disabled:opacity-60"
        >
          {busy === "link" ? "Making a link…" : "Make a private link"}
        </button>
        <p className="mt-2 text-xs text-text-soft">A private link works for one person, once. You can cancel it any time.</p>
      </div>

      {error && <p className="mb-3 px-1 text-sm text-text-soft">{error}</p>}

      <div className="space-y-2">
        {readers.map((r) => (
          <div key={r.id} className="rounded-2xl bg-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-[15px] text-text">{r.penName ?? "Private link"}</div>
                <div className="text-xs text-text-soft">
                  {STATUS_TEXT[r.status]}
                  {r.status === "active" && r.joinedAt ? ` · joined ${timeAgo(r.joinedAt)}` : ""}
                </div>
              </div>
              <button
                onClick={() => remove(r)}
                disabled={busy === r.id}
                className="shrink-0 text-xs text-text-soft active:opacity-70"
              >
                {actionLabel(r, confirmId === r.id)}
              </button>
            </div>
            {r.status === "link" && r.token && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  readOnly
                  value={`${origin}/beta/join/${r.token}`}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-lg border border-divider bg-transparent px-2.5 py-2 text-xs text-text-soft outline-none"
                />
                <button onClick={() => copy(r)} className="shrink-0 rounded-lg bg-strong px-3 py-2 text-xs font-semibold text-on-strong">
                  {copied === r.id ? "Copied" : "Copy"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
