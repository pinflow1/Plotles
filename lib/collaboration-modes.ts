// How each collaboration mode is named in the UI (same wording as the
// Create Story picker), and the participant cap each one implies.
export type Mode =
  | "solo"
  | "duo"
  | "anonymous_duo"
  | "multiple"
  | "public"
  | "public_anonymous"
  | "private"
  | "private_anonymous";

export const MODES: Mode[] = [
  "solo",
  "duo",
  "anonymous_duo",
  "multiple",
  "public",
  "public_anonymous",
  "private",
  "private_anonymous",
];

export const MODE_LABELS: Record<string, string> = {
  solo: "Write alone",
  duo: "Duo",
  anonymous_duo: "Anonymous Duo",
  multiple: "Multiple Writers",
  public: "Public Collaboration",
  public_anonymous: "Public Anonymous",
  private: "Private Collaboration",
  private_anonymous: "Private Anonymous",
};

// The same wording as the Create Story picker, in the order it shows them.
export const MODE_INFO: { value: Mode; label: string; description: string }[] = [
  { value: "solo", label: "Write alone", description: "Just you." },
  { value: "duo", label: "Duo", description: "Write with one person you know." },
  { value: "anonymous_duo", label: "Anonymous Duo", description: "Write with one anonymous writer." },
  { value: "multiple", label: "Multiple Writers", description: "Choose how many people can participate." },
  { value: "public", label: "Public Collaboration", description: "Let writers discover and join." },
  { value: "public_anonymous", label: "Public Anonymous", description: "Let writers join anonymously." },
  { value: "private", label: "Private Collaboration", description: "Choose who can participate." },
  { value: "private_anonymous", label: "Private Anonymous", description: "Controlled participation, anonymous identities." },
];

// Total writers INCLUDING the owner, or null for no cap. Duo modes are
// always exactly two; every other mode uses the project's own
// maxParticipants.
export function participantCap(mode: string, maxParticipants: number | null): number | null {
  return mode === "duo" || mode === "anonymous_duo" ? 2 : maxParticipants;
}

// Modes where a limit on total writers makes sense (and is optional). The duo
// modes are fixed at two, and solo has no one else.
export function modeHasCap(mode: Mode): boolean {
  return mode !== "solo" && mode !== "duo" && mode !== "anonymous_duo";
}

// The cap to store for a mode: two for the duo modes, the requested limit (2 to
// 50) where a limit makes sense, otherwise none. Same rules as creating a story.
export function maxParticipantsFor(mode: Mode, requested: unknown): number | null {
  if (mode === "duo" || mode === "anonymous_duo") return 2;
  if (mode !== "solo" && typeof requested === "number" && Number.isInteger(requested)) {
    return Math.max(2, Math.min(50, requested));
  }
  return null;
}
