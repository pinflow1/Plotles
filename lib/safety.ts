// The one place any screen asks for the Report / Block sheet. Same pattern as
// the idea-capture button: a global host (components/safety/SafetyHost.tsx,
// mounted once in the root layout) listens for an event, so a screen only has
// to call openSafety().

/** What a report is about — the body /api/reports expects, minus reason and details. */
export type ReportTarget =
  | { kind: "user"; userId: string }
  | { kind: "story"; projectId: string }
  | { kind: "collaborator"; projectId: string; collaboratorId: string }
  | { kind: "request"; requestId: string };

export type SafetyRequest = {
  /** How the sheet names them: a pen name, "Anonymous Writer 02", a story title. */
  label: string;
  report: ReportTarget;
  /**
   * Set only for a writer whose name is already visible. Leave it out for an
   * Anonymous Writer: they can be reported but not blocked, because a block
   * changes what the blocker sees and would give away who they are.
   */
  blockUserId?: string;
  /** Called when the sheet is closed after a block — e.g. to leave that writer's profile. */
  onBlocked?: () => void;
};

export const SAFETY_EVENT = "plotless:safety";

/** Fired after a block is added or lifted, so any open list can refresh. */
export const BLOCKS_CHANGED_EVENT = "plotless:blocks-changed";

export function openSafety(request: SafetyRequest) {
  window.dispatchEvent(new CustomEvent<SafetyRequest>(SAFETY_EVENT, { detail: request }));
}
