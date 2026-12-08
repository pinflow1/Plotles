import Link from "next/link";

// What a missing or off-limits page shows. It mirrors the offline screen in
// public/sw.js, so the two read as one app.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-8 text-center">
      <div className="mb-10 text-xs font-bold tracking-[0.16em] text-text">PLOTLESS</div>
      <h1 className="mb-3 font-serif text-[1.6rem] font-medium text-text">Page not found</h1>
      <p className="mb-8 max-w-[22rem] leading-relaxed text-text-soft">
        We couldn&apos;t find that page. It may have been moved or deleted.
      </p>
      <Link href="/" className="rounded-xl bg-strong px-[1.4rem] py-[0.9rem] text-sm font-semibold text-on-strong">
        Back to Plotless
      </Link>
    </main>
  );
}
