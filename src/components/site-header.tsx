import Link from "next/link";
import { sitePassword } from "@/lib/auth";

export function SiteHeader({
  date,
  status,
  updatedAt,
}: {
  date?: string;
  status?: string;
  updatedAt?: string;
}) {
  const gated = Boolean(sitePassword());
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-bg/85 backdrop-blur">
      <div className="desk-shell flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link href="/" className="text-lg font-bold tracking-tight">
            NQ daily trading desk
          </Link>
          {date ? (
            <p className="text-sm text-muted">
              {date}
              {status ? " · " + status : ""}
              {updatedAt ? " · updated " + updatedAt : ""}
            </p>
          ) : (
            <p className="text-sm text-muted">Personal futures desk</p>
          )}
        </div>
        <nav className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/" className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-text">
            Today
          </Link>
          <Link href="/archive" className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-text">
            Archive
          </Link>
          {gated ? (
            <form action="/api/logout" method="post">
              <button type="submit" className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-text">
                Log out
              </button>
            </form>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
