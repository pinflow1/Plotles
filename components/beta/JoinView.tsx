"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";

// Where a private link lands: what you are being asked to do, then accept.
// title is null when the link is not valid (used, cancelled, or never existed).
export function JoinView({ token, title, owner }: { token: string; title: string | null; owner: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setBusy(true);
    setError(null);
    try {
      const { projectId } = await api.post<{ projectId: string }>("/api/beta/join", { token });
      router.push(`/beta/${projectId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join. Try again.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper px-6 pb-16 pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="mx-auto max-w-sm">
        <span className="text-xs font-bold tracking-[0.16em] text-text">PLOTLESS</span>

        {title === null ? (
          <>
            <h1 className="mt-8 font-serif text-2xl text-text">This link isn’t valid</h1>
            <p className="mt-3 text-sm text-text-soft">
              It may have been used or cancelled. Ask the writer for a new one.
            </p>
            <button onClick={() => router.push("/collaborate")} className="mt-6 w-full rounded-xl bg-strong py-3 text-sm font-semibold text-on-strong">
              Back to Plotless
            </button>
          </>
        ) : (
          <>
            <h1 className="mt-8 font-serif text-2xl text-text">Read “{title}”?</h1>
            <p className="mt-3 text-sm text-text-soft">{owner} would like your feedback on an unpublished story.</p>

            <ul className="mt-5 list-disc space-y-2 pl-5 text-sm text-text">
              <li>You’ll read a private copy the writer sends in rounds. You can’t change it.</li>
              <li>It isn’t published. Read it here only, and don’t copy, share or repost any of it.</li>
              <li>Plotless can’t stop screenshots or copying, so this depends on you.</li>
              <li>You can stop reading at any time, and the writer can end your access.</li>
            </ul>

            {error && <p className="mt-4 text-sm text-text-soft">{error}</p>}
            <button
              onClick={accept}
              disabled={busy}
              className="mt-6 w-full rounded-xl bg-strong py-3 text-sm font-semibold text-on-strong disabled:opacity-60"
            >
              {busy ? "Joining…" : "Accept and start reading"}
            </button>
            <button onClick={() => router.push("/collaborate")} className="mt-2 w-full rounded-xl py-3 text-sm text-text-soft active:bg-active">
              Not now
            </button>
          </>
        )}
      </div>
    </main>
  );
}
