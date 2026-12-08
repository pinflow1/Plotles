import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

export default function IdeasLoading() {
  return (
    <PageSkeleton title="IDEAS">
      <SkeletonBlock className="h-[88px] rounded-xl" />
      <SkeletonBlock className="mb-6 mt-2 h-10 rounded-xl" />
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <SkeletonBlock key={i} className="h-[72px] rounded-2xl" />
        ))}
      </div>
    </PageSkeleton>
  );
}
