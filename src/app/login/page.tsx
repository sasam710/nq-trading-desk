import { redirect } from "next/navigation";
import { isDevUnlock, isLockedClosed, sitePassword } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (isDevUnlock()) redirect("/");
  const { error } = await searchParams;
  const locked = isLockedClosed();
  const gated = Boolean(sitePassword());

  return (
    <main className="desk-shell flex min-h-screen items-center justify-center py-16">
      <div className="panel w-full max-w-md p-6">
        <p className="tile-label">Private desk</p>
        <h1 className="mt-2 text-3xl font-bold">NQ daily trading desk</h1>
        {locked ? (
          <p className="mt-4 text-muted">
            This deployment is locked because <span className="mono">SITE_PASSWORD</span> is not set. Add it in the
            Vercel project settings, then redeploy.
          </p>
        ) : gated ? (
          <>
            <p className="mt-3 text-muted">Enter the site password to open today&apos;s plan.</p>
            <form action="/api/login" method="post" className="mt-6 space-y-4">
              <label className="block text-sm">
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2 text-text outline-none focus:border-entry"
                />
              </label>
              {error ? <p className="text-sm text-down">That password did not match.</p> : null}
              <button type="submit" className="w-full rounded-xl bg-entry px-4 py-2.5 font-bold text-[#071018]">
                Unlock
              </button>
            </form>
          </>
        ) : null}
      </div>
    </main>
  );
}
