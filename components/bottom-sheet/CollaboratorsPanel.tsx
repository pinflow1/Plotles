"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Flag, Search, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { Avatar } from "@/components/ui/Avatar";
import { Segmented } from "@/components/ui/Segmented";
import { BLOCKS_CHANGED_EVENT, openSafety } from "@/lib/safety";

// What the server says this viewer may know about each participant. On an
// anonymous story `label` is "Anonymous Writer 03", and the real identity
// only arrives (as `reveal`) when the viewer is the owner.
type Collaborator = {
  id: string;
  userId: string;
  role: "owner" | "edit" | "view";
  label: string;
  anonymous: boolean;
  anonymousNumber: number | null;
  isYou: boolean;
  reveal?: { penName: string; realName: string | null };
};
type PendingRequest = {
  id: string;
  role: "edit" | "view";
  message: string | null;
  createdAt: string;
  recipient: { id: string; penName: string; avatarUrl: string | null };
};
type Person = { id: string; penName: string; avatarUrl: string | null; bio: string | null; genres: string[] };
type IncomingRequest = {
  id: string;
  role: "edit" | "view";
  message: string | null;
  createdAt: string;
  initiator: { id: string; penName: string; avatarUrl: string | null; bio: string | null; genres: string[] };
};
type CollaboratorsResponse = {
  collaborators: Collaborator[];
  pendingRequests: PendingRequest[];
  incomingRequests: IncomingRequest[];
  waitingForPartner?: boolean;
};

export function CollaboratorsPanel({ projectId, isOwner, onBack }: { projectId: string; isOwner: boolean; onBack?: () => void }) {
  const [collaborators, setCollaborators] = useState<Collaborator[] | null>(null);
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [waitingForPartner, setWaitingForPartner] = useState(false);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api
      .get<CollaboratorsResponse>(`/api/projects/${projectId}/collaborators`)
      .then((r) => {
        setCollaborators(r.collaborators);
        setPending(r.pendingRequests);
        setIncoming(r.incomingRequests);
        setWaitingForPartner(!!r.waitingForPartner);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load collaborators."));
  }, [projectId]);

  // A block made from here takes that writer's join request off the list. People
  // already in the story stay in it.
  useEffect(() => {
    const reload = () => {
      api
        .get<CollaboratorsResponse>(`/api/projects/${projectId}/collaborators`)
        .then((r) => {
          setCollaborators(r.collaborators);
          setPending(r.pendingRequests);
          setIncoming(r.incomingRequests);
          setWaitingForPartner(!!r.waitingForPartner);
        })
        .catch(() => {});
    };
    window.addEventListener(BLOCKS_CHANGED_EVENT, reload);
    return () => window.removeEventListener(BLOCKS_CHANGED_EVENT, reload);
  }, [projectId]);

  // Search by pen name — no email involved anywhere in this flow.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const { users } = await api.get<{ users: Person[] }>(`/api/users/search?q=${encodeURIComponent(query.trim())}`);
        setResults(users);
      } catch {
        setResults([]);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  async function invite(person: Person) {
    setError(null);
    setInviting(true);
    setQuery("");
    setResults([]);
    try {
      const { request } = await api.post<{ request: PendingRequest }>(`/api/projects/${projectId}/collaborators`, {
        userId: person.id,
        role: "edit",
      });
      setPending((prev) => [request, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send that invite.");
    } finally {
      setInviting(false);
    }
  }

  async function respondToIncoming(requestId: string, status: "accepted" | "rejected") {
    setRespondingTo(requestId);
    setError(null);
    try {
      await api.patch(`/api/collaboration-requests/${requestId}`, { status });
      setIncoming((prev) => prev.filter((r) => r.id !== requestId));
      // Reload rather than adding the person locally: on an anonymous story
      // they join as "Anonymous Writer NN", which only the server knows.
      if (status === "accepted") {
        await api
          .get<CollaboratorsResponse>(`/api/projects/${projectId}/collaborators`)
          .then((r) => {
            setCollaborators(r.collaborators);
            setPending(r.pendingRequests);
            setIncoming(r.incomingRequests);
            setWaitingForPartner(!!r.waitingForPartner);
          })
          .catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't respond to that request.");
    } finally {
      setRespondingTo(null);
    }
  }

  async function cancelInvite(requestId: string) {
    try {
      await api.delete(`/api/collaboration-requests/${requestId}`);
      setPending((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't cancel that invite.");
    }
  }

  async function setRole(userId: string, role: "edit" | "view") {
    try {
      await api.patch(`/api/projects/${projectId}/collaborators/${userId}`, { role });
      setCollaborators((prev) => prev?.map((c) => (c.userId === userId ? { ...c, role } : c)) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't change that collaborator's access.");
    }
  }

  // A named writer can be reported or blocked. An Anonymous Writer can only be
  // reported: a block changes what you see, and that would give away who they are.
  function reportOrBlock(c: Collaborator) {
    openSafety({
      label: c.label,
      report: { kind: "collaborator", projectId, collaboratorId: c.userId },
      ...(c.anonymous ? {} : { blockUserId: c.userId }),
    });
  }

  async function remove(userId: string) {
    try {
      await api.delete(`/api/projects/${projectId}/collaborators/${userId}`);
      setCollaborators((prev) => prev?.filter((c) => c.userId !== userId) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove that collaborator.");
    }
  }

  return (
    <div>
      {onBack && (
        <div className="mb-3 flex items-center gap-2">
          <button onClick={onBack} aria-label="Back" className="rounded-lg p-1 text-text-soft active:bg-active">
            <ChevronLeft size={18} strokeWidth={1.8} />
          </button>
          <span className="text-[15px] text-text">Collaborators</span>
        </div>
      )}

      {isOwner && !waitingForPartner && (
        <div className="relative mb-3">
          <Search size={15} strokeWidth={1.8} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-soft" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by pen name"
            disabled={inviting}
            className="w-full rounded-lg border border-divider bg-transparent py-2 pl-9 pr-3 text-sm text-text outline-none placeholder:text-text-soft focus-visible:border-text disabled:opacity-60"
          />
          {results.length > 0 && (
            <div className="mt-2 space-y-1 rounded-xl bg-surface p-1.5">
              {results.map((u) => (
                <button key={u.id} onClick={() => invite(u)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left active:bg-active">
                  <Avatar name={u.penName} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text">{u.penName}</span>
                    {u.genres.length > 0 && <span className="block truncate text-xs text-text-soft">{u.genres.join(", ")}</span>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {error && <p className="mb-2 text-xs text-text-soft">{error}</p>}
      {isOwner && waitingForPartner && (
        <p className="mb-3 text-sm text-text-soft">
          Waiting for a partner. A writer who taps Match me in Find Stories will be paired with this story — you won&rsquo;t choose them, and you&rsquo;ll both start out anonymous.
        </p>
      )}

      <div className="space-y-2">
        {collaborators?.map((c) => {
          const isRevealed = !!revealed[c.id];
          // Owner only (the server sends `reveal` to nobody else): the
          // Anonymous Writer label stays put, and a tap shows who it is.
          return (
            <div key={c.id} className="flex items-center gap-3">
              <Avatar name={c.anonymous && c.anonymousNumber ? String(c.anonymousNumber).padStart(2, "0") : c.label} size="sm" />
              {c.reveal ? (
                <button
                  onClick={() => setRevealed((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                  aria-expanded={isRevealed}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block truncate text-sm text-text">{c.label}</span>
                  <span className="block truncate text-xs text-text-soft">
                    {isRevealed
                      ? c.reveal.realName
                        ? `${c.reveal.realName} · ${c.reveal.penName}`
                        : `${c.reveal.penName} · no real name set`
                      : "Tap to reveal"}
                  </span>
                </button>
              ) : (
                <div className="min-w-0 flex-1 truncate text-sm text-text">
                  {c.label}
                  {c.isYou && <span className="text-text-soft"> · you</span>}
                </div>
              )}
              {c.role === "owner" ? (
                <span className="text-xs text-text-soft">Owner</span>
              ) : isOwner ? (
                <div className="flex items-center gap-1.5">
                  <Segmented
                    value={c.role}
                    onChange={(v: "edit" | "view") => setRole(c.userId, v)}
                    options={[
                      { value: "edit", label: "Edit" },
                      { value: "view", label: "View" },
                    ]}
                  />
                  <button onClick={() => remove(c.userId)} aria-label="Remove collaborator" className="text-text-soft/60 active:text-text">
                    <X size={14} strokeWidth={1.8} />
                  </button>
                </div>
              ) : (
                <span className="text-xs capitalize text-text-soft">{c.role}</span>
              )}
              {!c.isYou && (
                <button
                  type="button"
                  onClick={() => reportOrBlock(c)}
                  aria-label={`Report or block ${c.label}`}
                  className="shrink-0 text-text-soft/60 active:text-text"
                >
                  <Flag size={14} strokeWidth={1.8} />
                </button>
              )}
            </div>
          );
        })}
        {collaborators?.length === 0 && pending.length === 0 && incoming.length === 0 && (
          <p className="text-sm text-text-soft">No one else has access yet.</p>
        )}
      </div>

      {isOwner && incoming.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-[11px] uppercase tracking-[0.06em] text-text-soft">Wants to join</div>
          <div className="space-y-2">
            {incoming.map((r) => (
              <div key={r.id} className="rounded-xl bg-surface p-3">
                <div className="flex items-center gap-3">
                  <Avatar name={r.initiator.penName} size="sm" />
                  <div className="min-w-0 flex-1 truncate text-sm text-text">{r.initiator.penName}</div>
                </div>
                {r.message && <p className="mt-2 text-sm text-text-soft">“{r.message}”</p>}
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => respondToIncoming(r.id, "rejected")}
                    disabled={respondingTo === r.id}
                    className="flex-1 rounded-lg bg-active py-1.5 text-xs font-medium text-text disabled:opacity-60"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => respondToIncoming(r.id, "accepted")}
                    disabled={respondingTo === r.id}
                    className="flex-1 rounded-lg bg-strong py-1.5 text-xs font-semibold text-on-strong disabled:opacity-60"
                  >
                    {respondingTo === r.id ? "Adding…" : "Accept"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {pending.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-[11px] uppercase tracking-[0.06em] text-text-soft">Invited · waiting to respond</div>
          <div className="space-y-2">
            {pending.map((r) => (
              <div key={r.id} className="flex items-center gap-3">
                <Avatar name={r.recipient.penName} size="sm" />
                <div className="min-w-0 flex-1 truncate text-sm text-text">{r.recipient.penName}</div>
                <span className="text-xs capitalize text-text-soft">{r.role}</span>
                {isOwner && (
                  <button onClick={() => cancelInvite(r.id)} aria-label="Cancel invite" className="text-text-soft/60 active:text-text">
                    <X size={14} strokeWidth={1.8} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
