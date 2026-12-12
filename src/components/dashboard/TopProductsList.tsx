import Link from "next/link";
import { Trophy } from "lucide-react";
import { Badge, EmptyState } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { TopProductSummary } from "@/services/dashboard";

export function TopProductsList({
  products,
  currency,
}: {
  products: TopProductSummary[];
  currency: string;
}) {
  return (
    <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-admin-fg">
            Top 5 Products by Revenue
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Best-performing items excluding cancelled orders
          </p>
        </div>
        <Link
          href="/products"
          className="text-xs font-medium text-admin-fg-muted hover:text-admin-fg transition-colors"
        >
          All products →
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
          title="No sales data yet"
          description="Top products will rank automatically as orders come in."
        />
      ) : (
        <ul className="divide-y divide-admin-border">
          {products.map((item, idx) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-admin-surface-muted text-xs font-semibold text-admin-fg-muted">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  {item.productId ? (
                    <Link
                      href={`/products/${item.productId}/edit`}
                      className="truncate text-sm font-medium text-admin-fg hover:underline block"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <p className="truncate text-sm font-medium text-admin-fg">
                      {item.title}
                    </p>
                  )}
                  <p className="text-xs text-admin-fg-muted">
                    {item.unitsSold} unit{item.unitsSold === 1 ? "" : "s"} sold
                  </p>
                </div>
              </div>

              <Badge variant="neutral" className="font-semibold">
                {formatCurrency(item.revenue, currency)}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
