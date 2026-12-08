import { SkeletonBlock } from "@/components/ui/PageSkeleton";

const LINES = ["w-full", "w-full", "w-11/12", "w-full", "w-3/4", "w-full", "w-full", "w-5/6", "w-2/3"];

// Shown the moment the editor is opened. The same bar and page margins as the
// real editor, with a few lines where the manuscript will be.
export default function EditorLoading() {
  return (
    <div className="relative">
      <p role="status" className="sr-only">
        Loading…
      </p>
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[env(safe-area-inset-top)]">
        <div className="h-10 w-10" />
        <SkeletonBlock className="h-3.5 w-32" />
        <div className="h-10 w-10" />
      </header>
      <div className="min-h-screen bg-paper px-6 pb-40 pt-[calc(env(safe-area-inset-top)+64px)]">
        <div className="mx-auto max-w-[65ch] space-y-3.5">
          <SkeletonBlock className="mb-6 h-7 w-2/3" />
          {LINES.map((width, i) => (
            <SkeletonBlock key={i} className={`h-3.5 ${width}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
