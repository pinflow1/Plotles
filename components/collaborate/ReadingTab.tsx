"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import type { BetaInvitationOut, BetaReadingOut } from "@/lib/beta-types";

type Data = { invitations: BetaInvitationOut[]; readings: BetaReadingOut[] };

// The reader's side of Collaborate: invitations to read, and stories being read.
export function ReadingTab() {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.get<Data>("/api/beta"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your reading.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function respond(readerId: string, accept: boolean) {
    setBusy(readerId);
    setError(null);
    try {
      await api.patch(`/api/beta/readers/${readerId}`, { accept });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not do that.");
    } finally {
      setBusy(null);
    }
  }

  function leave(readerId: string) {
    if (confirmId !== readerId) {
      setConfirmId(readerId); // first tap asks, second tap leaves
      return;
    }
    setConfirmId(null);
    respond(readerId, false);
  }

  if (!data) return <p className="px-1 text-sm text-text-soft">{error ?? "Loading…"}</p>;

  const empty = data.invitations.length === 0 && data.readings.length === 0;

  return (
    <div>
      {error && <p className="mb-3 px-1 text-sm text-text-soft">{error}</p>}

      {empty && (
        <p className="px-1 text-sm text-text-soft">
          Nothing here yet. When a writer invites you to read their story, it shows up here.
        </p>
      )}

      {data.invitations.length > 0 && (
        <section className="mb-6">
          <div className="mb-2 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Invitations</div>
          <div className="space-y-2">
            {data.invitations.map((i) => (
              <div key={i.readerId} className="rounded-2xl bg-surface p-4">
                <div className="font-serif text-lg text-text">{i.title}</div>
                <div className="mt-0.5 text-xs text-text-soft">
                  {i.owner} asked you to read · {timeAgo(i.invitedAt)}
                </div>
                <p className="mt-2 text-sm text-text-soft">
                  You’ll read a private copy and can’t change it. It isn’t published, so please don’t share it.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => respond(i.readerId, true)}
                    disabled={busy === i.readerId}
                    className="flex-1 rounded-xl bg-strong py-2.5 text-sm font-semibold text-on-strong disabled:opacity-60"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => respond(i.readerId, false)}
                    disabled={busy === i.readerId}
                    className="flex-1 rounded-xl bg-active py-2.5 text-sm font-medium text-text disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.readings.length > 0 && (
        <section>
          <div className="mb-2 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Reading</div>
          <div className="space-y-2">
            {data.readings.map((r) => (
              <div key={r.readerId} className="rounded-2xl bg-surface p-4">
                <div className="font-serif text-lg text-text">{r.title}</div>
                <div className="mt-0.5 text-xs text-text-soft">
                  {r.owner} · {r.latestRound ? `Round ${r.latestRound}` : "nothing sent yet"}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <button
                    onClick={() => router.push(`/beta/${r.projectId}`)}
                    className="rounded-xl bg-strong px-5 py-2 text-sm font-semibold text-on-strong"
                  >
                    Read
                  </button>
                  <button
                    onClick={() => leave(r.readerId)}
                    disabled={busy === r.readerId}
                    className="text-xs text-text-soft active:opacity-70"
                  >
                    {confirmId === r.readerId ? "Tap again to stop reading" : "Stop reading"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
