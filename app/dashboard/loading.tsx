import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

// Shown the moment Dashboard is tapped, while the server gathers the page.
// The block sizes are the real ones (heatmap, "Continue Writing" card, story
// covers), so the page doesn't jump when it arrives.
export default function DashboardLoading() {
  return (
    <PageSkeleton title="PLOTLESS">
      <SkeletonBlock className="h-[212px] rounded-2xl" />
      <SkeletonBlock className="mt-4 h-[282px] rounded-2xl" />
      <div className="mb-3 mt-8 flex h-5 items-center">
        <SkeletonBlock className="h-3 w-24" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <SkeletonBlock className="aspect-[3/4] w-full" />
            <div className="mt-1.5 flex h-5 items-center">
              <SkeletonBlock className="h-3 w-3/4" />
            </div>
            <div className="flex h-4 items-center">
              <SkeletonBlock className="h-2.5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}
