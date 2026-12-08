import { PageSkeleton } from "@/components/ui/PageSkeleton";

// Shown the moment Projects is tapped, while the server gathers the list.
export default function ProjectsLoading() {
  return (
    <PageSkeleton title="PROJECTS">
      <div className="space-y-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex min-h-[122px] gap-3.5 rounded-2xl bg-surface p-3.5 motion-safe:animate-pulse">
            <div className="h-[88px] w-[66px] shrink-0 rounded-lg bg-active" />
            <div className="min-w-0 flex-1 self-center">
              <div className="h-4 w-2/3 rounded-lg bg-active" />
              <div className="mt-2.5 h-3 w-1/2 rounded-lg bg-active" />
              <div className="mt-3 h-3 w-1/3 rounded-lg bg-active" />
            </div>
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}
