// Shared by the beta-reading routes and screens. Nothing server-only may go in
// here: client components import it.

export const BETA_NOTE_MAX = 500;
export const BETA_READERS_MAX = 10; // readers and unused links, per story, at a time
export const BETA_ROUNDS_MAX = 25;
export const BETA_FEEDBACK_MAX = 2000;
export const BETA_REPLY_MAX = 1000;
export const BETA_QUOTE_MAX = 300;
export const BETA_FEEDBACK_PER_CHAPTER_MAX = 100; // per reader

export type BetaChapterOut = {
  id: string;
  title: string;
  wordCount: number;
  read?: boolean; // only in what a reader sees: have they marked it read
};

// comment: a highlighted passage with a comment. chapter: general feedback on a
// chapter. review: a reader's overall review of a round.
export type BetaFeedbackKind = "comment" | "chapter" | "review";

export type BetaFeedbackOut = {
  id: string;
  roundId: string;
  chapterId: string | null;
  kind: BetaFeedbackKind;
  body: string;
  quote: string | null; // the highlighted passage, for a comment
  blockIndex: number | null; // where it sits in the frozen chapter
  startOffset: number | null;
  endOffset: number | null;
  addressed: boolean; // the writer marked it dealt with
  reply: string | null; // the writer's answer
  repliedAt: string | null;
  createdAt: string;
};

// What the owner sees: the same, with who wrote it.
export type BetaFeedbackForOwner = BetaFeedbackOut & { reader: string };

export type BetaRoundOut = {
  id: string;
  number: number;
  note: string | null;
  createdAt: string;
  chapters: BetaChapterOut[];
  feedback?: { total: number; open: number }; // only for the owner
  review?: BetaFeedbackOut | null; // only for a reader: their own overall review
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

// One round with everything readers said about it, for the owner.
export type BetaRoundFeedbackOut = {
  round: { id: string; number: number; note: string | null; createdAt: string };
  chapters: { id: string; title: string; readCount: number }[];
  readerCount: number; // readers reading right now
  feedback: BetaFeedbackForOwner[];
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
