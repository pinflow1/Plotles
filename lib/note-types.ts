// Shared by the notes routes and the notes panel. Nothing server-only may go
// in here: the panel is a client component and imports it.

export const NOTE_BODY_MAX = 2000;
export const NOTE_QUOTE_MAX = 300;
export const NOTES_PER_CHAPTER_MAX = 100; // per writer

export type NoteOut = {
  id: string;
  body: string;
  // The passage the writer had selected when they wrote the note, if any.
  quote: string | null;
  // false: only the writer sees it. true: everyone on the story does.
  shared: boolean;
  createdAt: string;
  mine: boolean;
  // What this viewer may call the writer: "You", a pen name, "Anonymous Writer 02"…
  author: string;
  canDelete: boolean;
};
