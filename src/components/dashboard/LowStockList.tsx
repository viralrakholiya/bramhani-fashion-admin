import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge, EmptyState } from "@/components/ui";
import type { LowStockVariantSummary } from "@/services/dashboard";

export function LowStockList({
  variants,
}: {
  variants: LowStockVariantSummary[];
}) {
  return (
    <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-admin-fg">
            Low Stock Alerts
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Variants with 5 or fewer units left
          </p>
        </div>
        <Link
          href="/products?stock=low_stock"
          className="text-xs font-medium text-admin-fg-muted hover:text-admin-fg transition-colors"
        >
          Catalog →
        </Link>
      </div>

      {variants.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          title="No low-stock alerts"
          description="Product variants with low inventory will be flagged here."
        />
      ) : (
        <ul className="divide-y divide-admin-border">
          {variants.map((item) => {
            const label = [item.size, item.color].filter(Boolean).join(" / ");
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <Link
                    href={`/products/${item.productId}/edit`}
                    className="truncate text-sm font-medium text-admin-fg hover:underline block"
                  >
                    {item.productTitle}
                  </Link>
                  <p className="truncate text-xs text-admin-fg-muted">
                    {label || "Default variant"}
                    {item.sku ? ` · ${item.sku}` : ""}
                  </p>
                </div>
                <Link href={`/products/${item.productId}/edit`}>
                  <Badge variant={item.stock === 0 ? "danger" : "warning"}>
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    {item.stock} left
                  </Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
