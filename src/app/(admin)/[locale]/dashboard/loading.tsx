import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="w-full space-y-6">
      {/* Header (matches PageHeader) */}
      <div className="space-y-3 border-b border-border/60 pb-7">
        <p className="admin-eyebrow">B·Customer</p>
        <Skeleton className="h-11 w-64 rounded-xl" />
        <Skeleton className="h-4 w-96 max-w-full rounded-full" />
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="surface-premium space-y-3 p-6"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-32 rounded-xl" />
          </div>
        ))}
      </div>

      {/* Chart Placeholder */}
      <div className="surface-premium space-y-4 p-6">
        <Skeleton className="h-6 w-32" />
        <div className="h-64 flex items-center justify-center">
          <Skeleton className="h-full w-full" />
        </div>
      </div>

      {/* Table Placeholder */}
      <div className="surface-premium space-y-4 p-6">
        <Skeleton className="h-6 w-32" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
