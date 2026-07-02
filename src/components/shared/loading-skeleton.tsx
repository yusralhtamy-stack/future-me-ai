import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-[var(--muted)]", className)}
      {...props}
    />
  );
}

export function CareerCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[var(--border)] p-4 space-y-3">
      <Skeleton className="h-16 w-16 rounded-xl" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function ImageSkeleton({ className }: { className?: string }) {
  return (
    <Skeleton className={cn("aspect-square w-full", className)} />
  );
}

export function DashboardStatSkeleton() {
  return (
    <div className="rounded-2xl border border-[var(--border)] p-6 space-y-2">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}

export { Skeleton };
