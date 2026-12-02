import Link from "next/link";

export default function RootNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
      <div className="max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-lg shadow-black/5">
        <h1 className="text-4xl font-bold">404</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          The page you are looking for could not be found.
        </p>
        <Link
          href="/en/dashboard"
          className="inline-flex mt-6 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}
