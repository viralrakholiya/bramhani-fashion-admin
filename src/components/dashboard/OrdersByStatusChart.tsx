"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui";
import type { OrderStatusCount } from "@/services/dashboard";

const emptySubscribe = () => () => {};

export function OrdersByStatusChart({
  data,
}: {
  data: OrderStatusCount[];
}) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const hasOrders = data.some((d) => d.count > 0);

  return (
    <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-admin-fg">
          Orders by Status
        </h2>
        <p className="text-xs text-admin-fg-muted">
          Distribution across fulfillment lifecycle stages
        </p>
      </div>

      {!mounted ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="relative h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                stroke="var(--admin-border)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="status"
                tick={{ fontSize: 10, fill: "var(--admin-fg-subtle)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "var(--admin-fg-subtle)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--admin-surface)",
                  borderColor: "var(--admin-border)",
                  borderRadius: "var(--admin-radius-md)",
                  color: "var(--admin-fg)",
                  fontSize: "12px",
                }}
                formatter={(val) => [Number(val ?? 0), "Orders"]}
              />
              <Bar
                dataKey="count"
                fill="var(--admin-primary)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>

          {!hasOrders && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="rounded-admin-md border border-admin-border bg-admin-surface/90 px-3.5 py-2 text-xs text-admin-fg-muted shadow-admin-sm">
                No orders placed yet.
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
