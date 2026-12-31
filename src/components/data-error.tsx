import type { DataIssue } from "@/lib/schema";

export function DataError({ issues }: { issues: DataIssue[] }) {
  return (
    <main className="desk-shell py-16">
      <div className="panel p-6">
        <p className="tile-label">Data error</p>
        <h1 className="mt-2 text-3xl font-bold">A data file could not be loaded</h1>
        <p className="mt-3 max-w-2xl text-muted">
          The desk reads JSON from <span className="mono">data/</span> at build time. Fix the file below and rebuild.
          No placeholder numbers are shown.
        </p>
        <ul className="mt-6 space-y-3">
          {issues.map((issue) => (
            <li key={issue.file + issue.message} className="rounded-xl border border-line bg-soft p-4">
              <div className="mono text-sm text-warn">{issue.file}</div>
              <div className="mt-1 text-sm text-text">{issue.message}</div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
