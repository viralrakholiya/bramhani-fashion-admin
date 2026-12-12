import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  Wallet,
} from "lucide-react";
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
import { AccessDenied } from "@/components/common/AccessDenied";
import { StatCard } from "@/components/dashboard/StatCard";
import { requireModulePage } from "@/lib/permissions";
import { formatCurrency } from "@/lib/utils";
import { getCustomerById } from "@/services/customers";
import { getStoreBranding } from "@/services/site-meta";

export const metadata: Metadata = {
  title: "Customer Profile",
};

const ORDER_STATUS_VARIANT: Record<string, BadgeVariant> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PACKED: "info",
  SHIPPED: "accent",
  DELIVERED: "success",
  CANCELLED: "danger",
  RETURNED: "neutral",
};

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireModulePage("customers");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Customers" />;
  }

  const { id } = await params;
  const [customer, branding] = await Promise.all([
    getCustomerById(id),
    getStoreBranding(),
  ]);

  if (!customer) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/customers"
            aria-label="Back to customers"
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
              {customer.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-admin-fg-muted">
              {customer.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {customer.phone}
                </span>
              )}
              {customer.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {customer.email}
                </span>
              )}
              <span>
                Customer since{" "}
                {new Date(customer.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Spent"
          value={formatCurrency(customer.totalSpent, branding.currency)}
          subtext="Excludes cancelled orders"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="Orders Placed"
          value={String(customer.ordersCount)}
          icon={<ShoppingBag className="h-4 w-4" />}
        />
        <StatCard
          label="Average Order Value"
          value={formatCurrency(customer.averageOrderValue, branding.currency)}
          icon={<Wallet className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
          <h2 className="text-base font-semibold text-admin-fg">
            Order History
          </h2>

          {customer.orders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="This customer has not placed any orders."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/orders/${order.id}`}
                        className="hover:underline"
                      >
                        #{order.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs text-admin-fg-muted">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{order.itemsCount}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ORDER_STATUS_VARIANT[order.status] ?? "neutral"
                        }
                      >
                        {order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(order.total, branding.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
          <h2 className="text-base font-semibold text-admin-fg">
            Saved Addresses ({customer.addresses.length})
          </h2>

          {customer.addresses.length === 0 ? (
            <p className="text-sm text-admin-fg-muted">
              No saved addresses on file.
            </p>
          ) : (
            <div className="space-y-3">
              {customer.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-admin-lg border border-admin-border bg-admin-surface-muted/40 p-3.5 text-sm space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-medium text-admin-fg">
                      <MapPin className="h-3.5 w-3.5 text-admin-fg-subtle" />
                      {addr.name}
                    </span>
                    {addr.isDefault && <Badge variant="accent">Default</Badge>}
                  </div>
                  <p className="text-xs text-admin-fg-muted">{addr.line1}</p>
                  {addr.line2 && (
                    <p className="text-xs text-admin-fg-muted">{addr.line2}</p>
                  )}
                  <p className="text-xs text-admin-fg-muted">
                    {addr.city}, {addr.state} {addr.pincode}
                  </p>
                  <p className="text-xs text-admin-fg-subtle">
                    Phone: {addr.phone}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
