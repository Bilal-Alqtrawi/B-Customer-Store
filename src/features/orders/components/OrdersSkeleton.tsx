export default function OrdersSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-muted/80" />
          <div className="h-4 w-72 rounded-lg bg-muted/50" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-muted/80" />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-border/50 bg-card">
        {/* Head */}
        <div className="h-12 bg-muted/40 border-b border-border/60" />

        {/* Body */}
        <div className="divide-y divide-border/50 px-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center justify-between py-4">
              {/* Table Row Data */}
              <div className="space-y-2 flex-1">
                <div className="h-4 w-32 rounded bg-muted/80" />
                <div className="h-3 w-48 rounded bg-muted/50" />
              </div>
              {/* Price */}
              <div className="h-4 w-16 rounded bg-muted/80 mx-6" />
              {/* Status */}
              <div className="h-6 w-20 rounded-full bg-muted/60 mx-6" />
              <div className="h-6 w-20 rounded-full bg-muted/60 mx-6" />
              {/* Data */}
              <div className="h-4 w-28 rounded bg-muted/50 mx-6 hidden md:block" />
              {/* Actions */}
              <div className="h-8 w-24 rounded-lg bg-muted/40" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
