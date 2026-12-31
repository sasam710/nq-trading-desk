import { isEndOfDay } from "@/lib/derive";
import { notFound } from "next/navigation";
import { DataError } from "@/components/data-error";
import { Desk } from "@/components/desk";
import { SiteHeader } from "@/components/site-header";
import { listArchiveDates, loadArchiveDay, loadLog } from "@/lib/load";

export const dynamicParams = false;

export async function generateStaticParams() {
  const dates = await listArchiveDates();
  return dates.map((date) => ({ date }));
}

export default async function ArchiveDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const loaded = await loadArchiveDay(date);
  if (!loaded.ok) {
    const missing = loaded.issues.some((issue) => /ENOENT|no such file/i.test(issue.message));
    if (missing) notFound();
    return (
      <>
        <SiteHeader />
        <DataError issues={loaded.issues} />
      </>
    );
  }
  const log = await loadLog();
  const day = loaded.data;
  return (
    <>
      <SiteHeader
        date={day.date}
        status={isEndOfDay(day) ? "End-of-day review" : day.status === "post-open" ? "Post-open update" : "Pre-open plan"}
        updatedAt={day.updatedAt}
      />
      <main className="desk-shell py-5 pb-16">
        <Desk day={day} log={log.ok ? log.data : []} journal={[]} archive />
      </main>
    </>
  );
}
