import * as React from "react";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string;
  subtext?: string;
  icon: React.ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm transition-colors",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-admin-fg-muted">
            {label}
          </p>
          <p className="text-2xl font-semibold tracking-tight text-admin-fg">
            {value}
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-admin-md bg-admin-surface-muted text-admin-fg-muted">
          {icon}
        </div>
      </div>
      {subtext && (
        <p className="mt-3 text-xs text-admin-fg-subtle">{subtext}</p>
      )}
    </div>
  );
}
