"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { BLOCKS_CHANGED_EVENT } from "@/lib/safety";
import { Avatar } from "@/components/ui/Avatar";

type Blocked = { userId: string; penName: string; avatarUrl: string | null; since: string };

/** Settings → Blocked writers: who you've blocked, and a way to undo it. */
export function BlockedWriters() {
  const [blocks, setBlocks] = useState<Blocked[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .get<{ blocks: Blocked[] }>("/api/blocks")
      .then((r) => {
        setBlocks(r.blocks);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load your blocked writers."));
  }, []);

  useEffect(() => {
    load();
    // A block made from a profile or a request while Settings is open.
    window.addEventListener(BLOCKS_CHANGED_EVENT, load);
    return () => window.removeEventListener(BLOCKS_CHANGED_EVENT, load);
  }, [load]);

  async function unblock(userId: string) {
    setBusyId(userId);
    setError(null);
    try {
      await api.delete(`/api/blocks?userId=${encodeURIComponent(userId)}`);
      setBlocks((list) => (list ? list.filter((b) => b.userId !== userId) : list));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't unblock that writer. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mb-7">
      <div className="mb-1.5 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Blocked writers</div>
      <div className="rounded-2xl bg-surface">
        {blocks === null ? (
          <p className="px-4 py-3 text-sm text-text-soft">{error ? "Couldn’t load this list." : "Loading…"}</p>
        ) : blocks.length === 0 ? (
          <p className="px-4 py-3 text-sm text-text-soft">You haven&rsquo;t blocked anyone.</p>
        ) : (
          blocks.map((b) => (
            <div
              key={b.userId}
              className="flex items-center gap-3 px-4 py-3 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider"
            >
              <Avatar name={b.penName} size="sm" />
              <span className="min-w-0 flex-1 truncate text-[15px] text-text">{b.penName}</span>
              <button
                type="button"
                onClick={() => unblock(b.userId)}
                disabled={busyId === b.userId}
                className="shrink-0 rounded-lg border border-divider px-3 py-1.5 text-sm text-text active:bg-active disabled:opacity-60"
              >
                {busyId === b.userId ? "Unblocking…" : "Unblock"}
              </button>
            </div>
          ))
        )}
      </div>
      {error && blocks !== null && <p className="mt-2 px-1 text-xs text-text-soft">{error}</p>}
    </section>
  );
}
