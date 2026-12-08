import type { ReactNode } from "react";

/**
 * A grey stand-in for something a page is about to show. It pulses gently, and
 * holds still for anyone whose phone is set to reduce motion.
 */
export function SkeletonBlock({
  className = "",
  tone = "surface",
}: {
  className?: string;
  /** "surface" for blocks sitting on the page, "active" for ones inside a surface card. */
  tone?: "surface" | "active";
}) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg motion-safe:animate-pulse ${tone === "surface" ? "bg-surface" : "bg-active"} ${className}`}
    />
  );
}

/**
 * The frame the loading screens draw inside: the same top bar and column as the
 * real screens, so nothing jumps when the page itself arrives. Next shows a
 * loading.tsx the moment you tap a link, while the server is still fetching.
 */
export function PageSkeleton({
  title,
  align = "center",
  children,
}: {
  title: ReactNode;
  /** "center" is the usual top bar (title between two buttons). "start" is the detail screens' (back button, title beside it). */
  align?: "center" | "start";
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper pb-16 pt-[env(safe-area-inset-top)]">
      <p role="status" className="sr-only">
        Loading…
      </p>
      {align === "start" ? (
        <header className="flex items-center gap-2 px-4 py-3">
          <div className="h-10 w-10" />
          <div className="text-xs font-bold tracking-[0.16em] text-text">{title}</div>
        </header>
      ) : (
        <header className="flex items-center justify-between px-4 py-3">
          <div className="h-10 w-10" />
          <div className="text-xs font-bold tracking-[0.16em] text-text">{title}</div>
          <div className="h-10 w-10" />
        </header>
      )}
      <div className="mx-auto max-w-lg px-5 pt-2">{children}</div>
    </div>
  );
}
