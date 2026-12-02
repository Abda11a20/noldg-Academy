import type { ReactNode } from "react";
import { Skeleton } from "../feedback/Skeleton";

export interface StatCardProps {
  label: string;
  value: string;
  trend?: string;
  icon?: ReactNode;
  loading?: boolean;
}

/** Displays a single editorial metric with prominent display numeral and calm caption. @param props Metric copy and loading state. */
export function StatCard({ label, value, trend, icon, loading = false }: StatCardProps) {
  return (
    <article className="bg-background px-3 py-3.5 sm:px-5 sm:py-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {loading ? (
            <Skeleton className="mb-2" height="lg" width="half" />
          ) : (
            <p className="font-display text-2xl font-bold leading-none text-foreground sm:text-4xl">
              {value}
            </p>
          )}
          <p className="mt-1.5 text-xs text-foreground-muted sm:mt-2 sm:text-sm">{label}</p>
          {trend && !loading ? <p className="mt-1 text-xs text-foreground-muted">{trend}</p> : null}
        </div>
        {icon ? <span className="text-foreground-muted">{icon}</span> : null}
      </div>
    </article>
  );
}
