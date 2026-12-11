// Shared by the beta-reading routes and screens. Nothing server-only may go in
// here: client components import it.

export const BETA_NOTE_MAX = 500;
export const BETA_READERS_MAX = 10; // readers and unused links, per story, at a time
export const BETA_ROUNDS_MAX = 25;

export type BetaChapterOut = { id: string; title: string; wordCount: number };

export type BetaRoundOut = {
  id: string;
  number: number;
  note: string | null;
  createdAt: string;
  chapters: BetaChapterOut[];
};

// link: a private link nobody has used yet. invited: asked by name, not yet
// answered. active: reading. declined / revoked: no longer reading.
export type BetaReaderStatus = "link" | "invited" | "active" | "declined" | "revoked";

export type BetaReaderOut = {
  id: string;
  status: BetaReaderStatus;
  penName: string | null; // empty while a private link is unused
  token: string | null; // only for an unused private link, and only the owner sees it
  createdAt: string;
  joinedAt: string | null;
};

// What the story's owner sees on the beta-reading screen.
export type BetaOverview = {
  chapters: BetaChapterOut[]; // the story's own chapters, to choose from
  rounds: BetaRoundOut[];
  readers: BetaReaderOut[];
};

// What a reader sees.
export type BetaInvitationOut = { readerId: string; title: string; owner: string; invitedAt: string };
export type BetaReadingOut = {
  readerId: string;
  projectId: string;
  title: string;
  owner: string;
  rounds: number;
  latestRound: number | null;
};
export type BetaStoryOut = { title: string; owner: string; rounds: BetaRoundOut[] };
