import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import {
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type BadgeVariant,
} from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { RecentOrderSummary } from "@/services/dashboard";

const ORDER_STATUS_VARIANT: Record<string, BadgeVariant> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PACKED: "info",
  SHIPPED: "accent",
  DELIVERED: "success",
  CANCELLED: "danger",
  RETURNED: "neutral",
};

const PAYMENT_STATUS_VARIANT: Record<string, BadgeVariant> = {
  PENDING: "warning",
  PAID: "success",
  FAILED: "danger",
  REFUNDED: "neutral",
};

export function RecentOrders({
  orders,
  currency,
}: {
  orders: RecentOrderSummary[];
  currency: string;
}) {
  return (
    <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-admin-fg">
            Recent Orders
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Latest orders placed on your storefront
          </p>
        </div>
        <Link
          href="/orders"
          className="text-xs font-medium text-admin-fg-muted hover:text-admin-fg transition-colors"
        >
          View all →
        </Link>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" aria-hidden="true" />}
          title="No orders yet"
          description="When customers place orders on your storefront, they will appear here."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-medium">
                  <Link
                    href={`/orders/${order.id}`}
                    className="hover:underline"
                  >
                    #{order.orderNumber}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="text-sm font-medium text-admin-fg">
                    {order.customerName}
                  </div>
                  <div className="text-xs text-admin-fg-muted">
                    {order.phone}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={ORDER_STATUS_VARIANT[order.status] ?? "neutral"}
                  >
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      PAYMENT_STATUS_VARIANT[order.paymentStatus] ?? "neutral"
                    }
                  >
                    {order.paymentStatus}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(order.total, currency)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
