import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

export default function StoryLoading() {
  return (
    <PageSkeleton title="STORY" align="start">
      <SkeletonBlock className="h-8 w-3/4" />
      <div className="mt-2 flex gap-1.5">
        <SkeletonBlock className="h-6 w-16 rounded-full" />
        <SkeletonBlock className="h-6 w-20 rounded-full" />
      </div>
      <SkeletonBlock className="mt-4 h-4 w-full" />
      <SkeletonBlock className="mt-2 h-4 w-5/6" />
      <SkeletonBlock className="mt-6 h-36 rounded-2xl" />
    </PageSkeleton>
  );
}
