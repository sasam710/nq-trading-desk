import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { listArchiveDates, loadArchiveDay } from "@/lib/load";

export default async function ArchiveIndexPage() {
  const dates = await listArchiveDates();
  const rows = await Promise.all(
    dates.map(async (date) => {
      const loaded = await loadArchiveDay(date);
      return { date, loaded };
    }),
  );

  return (
    <>
      <SiteHeader />
      <main className="desk-shell py-8 pb-16">
        <h1 className="text-3xl font-bold">Archive</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Past sessions live in <span className="mono">data/archive/YYYY-MM-DD.json</span>. Each file uses the same schema as{" "}
          <span className="mono">data/day.json</span>.
        </p>
        {rows.length === 0 ? (
          <div className="panel mt-6 px-4 py-8 text-center text-muted">No archived days yet.</div>
        ) : (
          <ul className="mt-6 space-y-3">
            {rows.map(({ date, loaded }) => (
              <li key={date} className="panel p-4">
                {loaded.ok ? (
                  <Link href={`/archive/${date}`} className="block">
                    <div className="font-bold">{loaded.data.date}</div>
                    <div className="text-sm text-muted">
                      {loaded.data.statusLine} · NQ {loaded.data.price.toLocaleString("en-US")}
                    </div>
                  </Link>
                ) : (
                  <div>
                    <div className="mono text-warn">data/archive/{date}.json</div>
                    <div className="text-sm text-muted">{loaded.issues.map((i) => i.message).join("; ")}</div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
