import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

export default function CollaborateLoading() {
  return (
    <PageSkeleton title="COLLABORATE">
      <div className="mb-5 flex gap-2">
        <SkeletonBlock className="h-10 w-24 rounded-xl" />
        <SkeletonBlock className="h-10 w-28 rounded-xl" />
        <SkeletonBlock className="h-10 w-24 rounded-xl" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <SkeletonBlock key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    </PageSkeleton>
  );
}
