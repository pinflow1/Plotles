import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

export default function NewStoryLoading() {
  return (
    <PageSkeleton title="NEW STORY">
      <div className="space-y-6">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-52 rounded-2xl" />
      </div>
    </PageSkeleton>
  );
}
