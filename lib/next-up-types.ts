// Shared by the next-up route and the screens that show it. Nothing
// server-only may go in here: the screens are client components.

export const NEXT_UP_MAX = 200;

export type NextUpOut = {
  id: string;
  body: string;
  // false: only the writer sees it. true: everyone on the story does.
  shared: boolean;
  updatedAt: string;
  mine: boolean;
  // What this viewer may call the writer: "You", a pen name, "Anonymous Writer 02"…
  author: string;
};

export type NextUpResponse = {
  mine: NextUpOut | null;
  // Lines other writers shared on this chapter, newest first.
  others: NextUpOut[];
  canShare: boolean;
};
