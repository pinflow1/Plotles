import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

// Shown the moment a story is opened, while the server gathers it.
export default function ProjectLoading() {
  return (
    <PageSkeleton title={<SkeletonBlock className="h-3.5 w-32" />}>
      <div className="flex flex-col items-center text-center">
        <SkeletonBlock className="h-32 w-24" />
        <SkeletonBlock className="mt-4 h-7 w-48" />
        <SkeletonBlock className="mt-2.5 h-3 w-56" />
        <SkeletonBlock className="mt-2 h-3 w-40" />
        <SkeletonBlock className="mt-5 h-12 w-full max-w-xs rounded-xl" />
      </div>
      <div className="mt-8 space-y-2.5">
        {[0, 1, 2].map((i) => (
          <SkeletonBlock key={i} className="h-14 w-full rounded-2xl" />
        ))}
      </div>
    </PageSkeleton>
  );
}
