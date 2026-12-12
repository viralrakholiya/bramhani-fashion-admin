"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui";
import { cn, formatCurrency } from "@/lib/utils";
import type { DailySalesPoint, DashboardRangeDays } from "@/services/dashboard";

const emptySubscribe = () => () => {};

const RANGES: DashboardRangeDays[] = [7, 30, 90];

export function SalesChart({
  data,
  rangeDays,
  currency,
}: {
  data: DailySalesPoint[];
  rangeDays: DashboardRangeDays;
  currency: string;
}) {
  const router = useRouter();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const hasAnySales = data.some((d) => d.revenue > 0 || d.orders > 0);

  return (
    <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-admin-fg">
            Sales Overview
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Daily revenue across the last {rangeDays} days
          </p>
        </div>

        <div
          role="group"
          aria-label="Sales chart date range"
          className="inline-flex items-center rounded-admin-md border border-admin-border bg-admin-surface-muted p-0.5"
        >
          {RANGES.map((days) => {
            const active = rangeDays === days;
            return (
              <button
                key={days}
                type="button"
                onClick={() =>
                  router.push(days === 30 ? "/" : `/?range=${days}`)
                }
                className={cn(
                  "rounded-admin-sm px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-admin-surface text-admin-fg shadow-admin-sm"
                    : "text-admin-fg-muted hover:text-admin-fg"
                )}
              >
                {days}d
              </button>
            );
          })}
        </div>
      </div>

      {!mounted ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="relative h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--admin-accent)"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--admin-accent)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--admin-border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--admin-fg-subtle)" }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--admin-fg-subtle)" }}
                axisLine={false}
                tickLine={false}
                width={52}
                tickFormatter={(v) =>
                  v === 0 ? "0" : formatCurrency(Number(v), currency)
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--admin-surface)",
                  borderColor: "var(--admin-border)",
                  borderRadius: "var(--admin-radius-md)",
                  color: "var(--admin-fg)",
                  fontSize: "12px",
                }}
                formatter={(value) => [
                  formatCurrency(Number(value ?? 0), currency),
                  "Revenue",
                ]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="var(--admin-accent)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#salesFill)"
              />
            </AreaChart>
          </ResponsiveContainer>

          {!hasAnySales && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="rounded-admin-md border border-admin-border bg-admin-surface/90 px-3.5 py-2 text-xs text-admin-fg-muted shadow-admin-sm">
                No completed orders recorded in the last {rangeDays} days yet.
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
