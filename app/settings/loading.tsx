import { PageSkeleton, SkeletonBlock } from "@/components/ui/PageSkeleton";

export default function SettingsLoading() {
  return (
    <PageSkeleton title="SETTINGS">
      {[0, 1, 2].map((i) => (
        <div key={i} className="mb-6">
          <SkeletonBlock className="mb-2 h-3 w-20" />
          <SkeletonBlock className="h-[132px] rounded-2xl" />
        </div>
      ))}
    </PageSkeleton>
  );
}
