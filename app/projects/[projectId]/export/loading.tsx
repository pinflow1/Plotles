import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

// The story's own loading screen sits one level up; Export gets its own so it
// doesn't flash a story page first.
export default function ExportLoading() {
  return (
    <PageSkeleton title="EXPORT">
      <SkeletonBlock className="mb-6 h-[68px] rounded-2xl" />
      <SkeletonBlock className="mb-2 h-3 w-24" />
      <SkeletonBlock className="h-[232px] rounded-2xl" />
    </PageSkeleton>
  );
}
