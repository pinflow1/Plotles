"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useEditorPreferences, FONT_LABELS } from "@/lib/editor-preferences";
import { useTheme, type ThemeMode } from "@/lib/theme-context";
import { useSessionCache } from "@/lib/session-cache";
import { api } from "@/lib/api-client";
import { Segmented } from "@/components/ui/Segmented";
import { NavDrawer } from "@/components/navigation/NavDrawer";
import { SUPPORT_EMAIL } from "@/components/legal/LegalPage";
import { DeleteAccountPanel } from "@/components/settings/DeleteAccountPanel";
import { BlockedWriters } from "@/components/settings/BlockedWriters";
import { CollaboratorsPanel } from "@/components/bottom-sheet/CollaboratorsPanel";

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mb-7">
      <div className="mb-1.5 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">{label}</div>
      <div className="rounded-2xl bg-surface">{children}</div>
    </section>
  );
}

function Row({ label, value, onClick }: { label: string; value?: React.ReactNode; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className="flex w-full items-center justify-between px-4 py-3 text-left first:rounded-t-2xl last:rounded-b-2xl [&:not(:first-child)]:border-t [&:not(:first-child)]:border-divider active:bg-active"
    >
      <span className="text-[15px] text-text">{label}</span>
      {typeof value === "string" ? <span className="text-sm text-text-soft">{value}</span> : value}
    </Tag>
  );
}

type Profile = { bio: string | null; realName: string | null; genres: string[]; interests: string[] };

// Comma list in, trimmed array out — plain text input rather than a tag
// picker, per "lightweight, not a social platform."
function parseList(v: string): string[] {
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}

export function SettingsView({
  user,
}: {
  user: { penName: string; email: string; avatarUrl: string | null } & Profile;
}) {
  const router = useRouter();
  const { fontFamily, textSize } = useEditorPreferences();
  const { mode, setMode } = useTheme();
  const { current } = useSessionCache();
  const isProjectOwner = current?.role === "owner";
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [profile, setProfile] = useState<Profile>({ bio: user.bio, realName: user.realName, genres: user.genres, interests: user.interests });
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftBio, setDraftBio] = useState(profile.bio ?? "");
  const [draftGenres, setDraftGenres] = useState(profile.genres.join(", "));
  const [draftInterests, setDraftInterests] = useState(profile.interests.join(", "));
  const [draftRealName, setDraftRealName] = useState(profile.realName ?? "");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  function openProfileEditor() {
    setDraftBio(profile.bio ?? "");
    setDraftGenres(profile.genres.join(", "));
    setDraftInterests(profile.interests.join(", "));
    setDraftRealName(profile.realName ?? "");
    setProfileError(null);
    setEditingProfile(true);
  }

  async function saveProfile() {
    setProfileBusy(true);
    setProfileError(null);
    const bio = draftBio.trim() || null;
    const genres = parseList(draftGenres);
    const interests = parseList(draftInterests);
    const realName = draftRealName.trim() || null;
    try {
      await api.patch("/api/auth/me", { bio, realName, genres, interests });
      setProfile({ bio, realName, genres, interests });
      setEditingProfile(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Couldn't save your profile.");
    } finally {
      setProfileBusy(false);
    }
  }

  async function signOut() {
    await api.post("/api/auth/logout");
    router.replace("/login");
    router.refresh();
  }

  async function deleteProject() {
    if (!current) return;
    setDeleting(true);
    try {
      await api.delete(`/api/projects/${current.projectId}`);
      router.replace("/projects");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper pb-16 pt-[env(safe-area-inset-top)]">
      <header className="flex items-center justify-between px-4 py-3">
        <button onClick={() => setDrawerOpen(true)} aria-label="Menu" className="rounded-lg p-2.5 text-text active:bg-active">
          <ChevronLeft size={20} strokeWidth={1.6} />
        </button>
        <span className="text-xs font-bold tracking-[0.16em] text-text">SETTINGS</span>
        <div className="w-9" />
      </header>

      <div className="mx-auto max-w-lg px-5 pt-3">
        <Section label="Writing">
          <Row label="Font" value={FONT_LABELS[fontFamily]} />
          <Row label="Text Size" value={`${textSize}px`} />
          <Row label="Autosave" value="On" />
          <Row label="Focus Mode" value="Set from Quick Tools" />
        </Section>

        <Section label="Appearance">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-[15px] text-text">Theme</span>
            <Segmented
              value={mode}
              onChange={(v: ThemeMode) => setMode(v)}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "system", label: "System" },
              ]}
            />
          </div>
        </Section>

        <Section label="Writer Profile">
          {/* What Find Writers searches/displays — lightweight on purpose. Real name is the exception: private, never shown there. */}
          {!editingProfile ? (
            <>
              <Row label="Bio" value={profile.bio || "Not set"} onClick={openProfileEditor} />
              <Row label="Genres" value={profile.genres.length ? profile.genres.join(", ") : "Not set"} onClick={openProfileEditor} />
              <Row label="Interests" value={profile.interests.length ? profile.interests.join(", ") : "Not set"} onClick={openProfileEditor} />
              <Row label="Real name (private)" value={profile.realName || "Not set"} onClick={openProfileEditor} />
            </>
          ) : (
            <div className="space-y-3 px-4 py-3">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-soft">Bio</span>
                <textarea
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  rows={3}
                  maxLength={280}
                  placeholder="A couple of sentences about you as a writer"
                  className="mt-1.5 w-full resize-none rounded-lg bg-active px-3 py-2 text-sm text-text outline-none placeholder:text-text-soft"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-soft">Genres</span>
                <input
                  value={draftGenres}
                  onChange={(e) => setDraftGenres(e.target.value)}
                  placeholder="Fantasy, Mystery, Dark Fiction"
                  className="mt-1.5 w-full rounded-lg bg-active px-3 py-2 text-sm text-text outline-none placeholder:text-text-soft"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-soft">Interests</span>
                <input
                  value={draftInterests}
                  onChange={(e) => setDraftInterests(e.target.value)}
                  placeholder="Character development, World building"
                  className="mt-1.5 w-full rounded-lg bg-active px-3 py-2 text-sm text-text outline-none placeholder:text-text-soft"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-soft">Real name (private)</span>
                <input
                  value={draftRealName}
                  onChange={(e) => setDraftRealName(e.target.value)}
                  maxLength={80}
                  placeholder="Optional"
                  className="mt-1.5 w-full rounded-lg bg-active px-3 py-2 text-sm text-text outline-none placeholder:text-text-soft"
                />
                <span className="mt-1.5 block text-xs text-text-soft">
                  Never shown in Find Writers. Only a story owner sees it, and only when they tap your Anonymous Writer name.
                </span>
              </label>
              {profileError && <p className="text-xs text-text-soft">{profileError}</p>}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setEditingProfile(false)}
                  className="flex-1 rounded-lg bg-active py-1.5 text-xs font-medium text-text"
                >
                  Cancel
                </button>
                <button
                  onClick={saveProfile}
                  disabled={profileBusy}
                  className="flex-1 rounded-lg bg-strong py-1.5 text-xs font-semibold text-on-strong disabled:opacity-60"
                >
                  {profileBusy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          )}
        </Section>

        {current ? (
          <>
            <Section label={`Collaboration · ${current.projectTitle}`}>
              <div className="px-4 py-3">
                <CollaboratorsPanel projectId={current.projectId} isOwner={isProjectOwner} />
              </div>
            </Section>

            <Section label="Data">
              {current.role === "owner" || current.role === "edit" ? (
                <Row label="Export" value="Word, PDF, e-book, text" onClick={() => router.push(`/projects/${current.projectId}/export`)} />
              ) : (
                <Row label="Export" value="Owners and editors only" />
              )}
            </Section>
          </>
        ) : (
          <p className="mb-7 px-1 text-sm text-text-soft">Open a story to see its collaboration and data settings here.</p>
        )}

        <BlockedWriters />

        <Section label="Account">
          <Row label="Pen name" value={user.penName} />
          <Row label="Email" value={user.email} />
          <Row label="Sign out" onClick={signOut} />
        </Section>

        <Section label="Help">
          <Row label="Terms of Use" onClick={() => router.push("/terms")} />
          <Row label="Privacy Policy" onClick={() => router.push("/privacy")} />
          <Row label="Contact support" value={SUPPORT_EMAIL} onClick={() => (window.location.href = `mailto:${SUPPORT_EMAIL}`)} />
        </Section>

        {current && isProjectOwner && (
          <section className="mt-10 border-t border-divider pt-5">
            <div className="mb-1.5 px-1 text-xs uppercase tracking-[0.08em] text-text-soft">Danger Zone</div>
            <div className="rounded-2xl bg-surface px-4 py-3">
              {!confirmingDelete ? (
                <button onClick={() => setConfirmingDelete(true)} className="text-[15px] text-text">
                  Delete “{current.projectTitle}”
                </button>
              ) : (
                <div>
                  <p className="mb-3 text-sm text-text-soft">This permanently deletes the story for every collaborator. There&rsquo;s no undo.</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmingDelete(false)}
                      className="flex-1 rounded-lg bg-active py-2 text-sm text-text"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={deleteProject}
                      disabled={deleting}
                      className="flex-1 rounded-lg bg-strong py-2 text-sm font-semibold text-on-strong disabled:opacity-60"
                    >
                      {deleting ? "Deleting…" : "Delete permanently"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        <DeleteAccountPanel />
      </div>

      <NavDrawer open={drawerOpen} onOpenChange={setDrawerOpen} user={user} active="settings" />
    </div>
  );
}
