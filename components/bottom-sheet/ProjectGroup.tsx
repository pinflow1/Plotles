import { BookOpen, ImageIcon, Download, Eye, Users, Settings as SettingsIcon, ChevronRight } from "lucide-react";
import { GroupLabel } from "@/components/ui/Chip";

function ProjectRow({
  icon: Icon,
  label,
  onClick,
  disabled,
  note,
}: {
  icon: typeof BookOpen;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  note?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-3 px-5 py-[13px] text-left transition-colors active:bg-active disabled:active:bg-transparent"
    >
      <Icon size={18} strokeWidth={1.6} className={disabled ? "text-text-soft/50" : "text-text"} />
      <span className={`flex-1 text-[15px] ${disabled ? "text-text-soft/50" : "text-text"}`}>{label}</span>
      {note && <span className="text-xs text-text-soft">{note}</span>}
      {!disabled && <ChevronRight size={16} strokeWidth={1.6} className="text-text-soft" />}
    </button>
  );
}

export function ProjectGroup({
  onChapters,
  onCollaborators,
  onExport,
  onSettings,
  onCover,
  coverBusy,
  coverNote,
  onBeta,
}: {
  onChapters: () => void;
  onCollaborators: () => void;
  // Left out (or null) when this person can't export — only the owner and editors can.
  onExport?: (() => void) | null;
  onSettings: () => void;
  // Opens the picture picker for the story cover. Left out (or null) for people who can't edit.
  onCover?: (() => void) | null;
  coverBusy?: boolean;
  coverNote?: string;
  // Opens beta reading. Left out (or null) for anyone but the story's owner.
  onBeta?: (() => void) | null;
}) {
  return (
    <div>
      <GroupLabel>Project</GroupLabel>
      <ProjectRow icon={BookOpen} label="Chapters" onClick={onChapters} />
      <ProjectRow
        icon={ImageIcon}
        label="Cover"
        onClick={onCover ?? (() => {})}
        disabled={!onCover || coverBusy}
        note={coverNote ?? (onCover ? undefined : "Editors only")}
      />
      <ProjectRow icon={Eye} label="Beta readers" onClick={onBeta ?? (() => {})} disabled={!onBeta} note={onBeta ? undefined : "Owner only"} />
      <ProjectRow icon={Download} label="Export" onClick={onExport ?? (() => {})} disabled={!onExport} note={onExport ? undefined : "Editors only"} />
      <ProjectRow icon={Users} label="Collaborators" onClick={onCollaborators} />
      <ProjectRow icon={SettingsIcon} label="Settings" onClick={onSettings} />
    </div>
  );
}
