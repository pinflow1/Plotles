import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

export default function WriterLoading() {
  return (
    <PageSkeleton title="WRITER" align="start">
      <div className="flex items-center gap-4">
        <SkeletonBlock className="h-14 w-14 rounded-full" />
        <SkeletonBlock className="h-8 w-40" />
      </div>
      <SkeletonBlock className="mt-4 h-4 w-full" />
      <SkeletonBlock className="mt-2 h-4 w-2/3" />
      <SkeletonBlock className="mt-8 h-28 rounded-2xl" />
    </PageSkeleton>
  );
}
