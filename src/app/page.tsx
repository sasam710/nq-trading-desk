import { isEndOfDay } from "@/lib/derive";
import { DataError } from "@/components/data-error";
import { Desk } from "@/components/desk";
import { SiteHeader } from "@/components/site-header";
import { loadDesk } from "@/lib/load";

export default async function HomePage() {
  const desk = await loadDesk();
  if (!desk.ok) {
    return (
      <>
        <SiteHeader />
        <DataError issues={desk.issues} />
      </>
    );
  }
  const { day, log, journal } = desk.data;
  return (
    <>
      <SiteHeader
        date={day.date}
        status={isEndOfDay(day) ? "End-of-day review" : day.status === "post-open" ? "Post-open update" : "Pre-open plan"}
        updatedAt={day.updatedAt}
      />
      <main className="desk-shell py-5 pb-16">
        <Desk day={day} log={log} journal={journal} />
      </main>
    </>
  );
}
