"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { Download, Eye, Plus, ShoppingBag } from "lucide-react";
import { Badge, Button, Select, type BadgeVariant } from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { formatCurrency } from "@/lib/utils";
import type { OrderListFilters, OrderListItem } from "@/services/orders";

const ORDER_STATUS_VARIANT: Record<OrderStatus, BadgeVariant> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PACKED: "info",
  SHIPPED: "accent",
  DELIVERED: "success",
  CANCELLED: "danger",
  RETURNED: "neutral",
};

const PAYMENT_STATUS_VARIANT: Record<PaymentStatus, BadgeVariant> = {
  PENDING: "warning",
  PAID: "success",
  FAILED: "danger",
  REFUNDED: "neutral",
};

export function OrdersClient({
  items,
  total,
  page,
  pageSize,
  pageCount,
  filters,
  currency,
}: {
  items: OrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  filters: OrderListFilters;
  currency: string;
}) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(filters.search ?? "");

  const navigateWithFilters = React.useCallback(
    (patch: Partial<OrderListFilters>) => {
      const next: OrderListFilters = { ...filters, ...patch };
      const params = new URLSearchParams();
      if (next.search?.trim()) params.set("search", next.search.trim());
      if (next.status && next.status !== "all") {
        params.set("status", next.status);
      }
      if (next.paymentStatus && next.paymentStatus !== "all") {
        params.set("paymentStatus", next.paymentStatus);
      }
      if (next.paymentMethod && next.paymentMethod !== "all") {
        params.set("paymentMethod", next.paymentMethod);
      }
      if (next.dateFrom) params.set("dateFrom", next.dateFrom);
      if (next.dateTo) params.set("dateTo", next.dateTo);
      if (next.page && next.page > 1) params.set("page", String(next.page));

      const qs = params.toString();
      router.push(qs ? `/orders?${qs}` : "/orders");
    },
    [filters, router]
  );

  React.useEffect(() => {
    const trimmed = searchValue.trim();
    if (trimmed === (filters.search ?? "")) return;
    const timer = setTimeout(() => {
      navigateWithFilters({ search: trimmed, page: 1 });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue, filters.search, navigateWithFilters]);

  const exportUrl = React.useMemo(() => {
    const params = new URLSearchParams({ type: "orders" });
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    if (filters.status && filters.status !== "all") {
      params.set("status", filters.status);
    }
    if (filters.paymentStatus && filters.paymentStatus !== "all") {
      params.set("paymentStatus", filters.paymentStatus);
    }
    if (filters.paymentMethod && filters.paymentMethod !== "all") {
      params.set("paymentMethod", filters.paymentMethod);
    }
    if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
    if (filters.dateTo) params.set("dateTo", filters.dateTo);
    return `/api/export?${params.toString()}`;
  }, [filters]);

  const columns: DataTableColumn<OrderListItem>[] = [
    {
      accessorKey: "orderNumber",
      header: "Order",
      cell: ({ row }) => {
        const o = row.original;
        return (
          <div>
            <Link
              href={`/orders/${o.id}`}
              className="font-semibold text-admin-fg hover:underline"
            >
              #{o.orderNumber}
            </Link>
            <p className="text-xs text-admin-fg-muted">
              {new Date(o.createdAt).toLocaleDateString()}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => {
        const o = row.original;
        return (
          <div className="min-w-[150px]">
            <p className="font-medium text-admin-fg">{o.customerName}</p>
            <p className="text-xs text-admin-fg-muted">
              {o.phone}
              {o.email ? ` · ${o.email}` : ""}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "itemCount",
      header: "Items",
      cell: ({ row }) => (
        <span className="text-sm text-admin-fg">
          {row.original.itemCount} item{row.original.itemCount === 1 ? "" : "s"}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={ORDER_STATUS_VARIANT[row.original.status]}>
          {row.original.status}
        </Badge>
      ),
    },
    {
      accessorKey: "paymentStatus",
      header: "Payment",
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <Badge variant={PAYMENT_STATUS_VARIANT[row.original.paymentStatus]}>
            {row.original.paymentStatus}
          </Badge>
          <span className="text-[11px] text-admin-fg-subtle">
            {row.original.paymentMethod}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => (
        <span className="font-semibold text-admin-fg">
          {formatCurrency(row.original.total, currency)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Link
            href={`/orders/${row.original.id}`}
            aria-label={`View order ${row.original.orderNumber}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-admin-md border border-admin-border px-2.5 text-xs font-medium text-admin-fg transition-colors hover:bg-admin-surface-hover"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Manage</span>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Orders
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Manage fulfillment statuses, tracking, payments, and phone/WhatsApp
            orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={exportUrl}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3.5 text-sm font-medium text-admin-fg shadow-admin-sm transition-colors hover:bg-admin-surface-hover"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </a>
          <Link href="/orders/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>
              Create Order Manually
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-admin-xl border border-admin-border bg-admin-surface p-4 shadow-admin-sm md:grid-cols-6">
        <SearchInput
          value={searchValue}
          onChange={setSearchValue}
          placeholder="Order #, phone, email..."
          className="md:col-span-2"
        />

        <Select
          aria-label="Filter by order status"
          value={filters.status ?? "all"}
          onChange={(e) =>
            navigateWithFilters({
              status: e.target.value as OrderStatus | "all",
              page: 1,
            })
          }
          options={[
            { label: "All statuses", value: "all" },
            ...Object.values(OrderStatus).map((s) => ({ label: s, value: s })),
          ]}
        />

        <Select
          aria-label="Filter by payment status"
          value={filters.paymentStatus ?? "all"}
          onChange={(e) =>
            navigateWithFilters({
              paymentStatus: e.target.value as PaymentStatus | "all",
              page: 1,
            })
          }
          options={[
            { label: "All payment statuses", value: "all" },
            ...Object.values(PaymentStatus).map((s) => ({ label: s, value: s })),
          ]}
        />

        <Select
          aria-label="Filter by payment method"
          value={filters.paymentMethod ?? "all"}
          onChange={(e) =>
            navigateWithFilters({
              paymentMethod: e.target.value as PaymentMethod | "all",
              page: 1,
            })
          }
          options={[
            { label: "All methods", value: "all" },
            { label: "COD", value: PaymentMethod.COD },
            { label: "ONLINE", value: PaymentMethod.ONLINE },
          ]}
        />

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="Date from"
            value={filters.dateFrom ?? ""}
            onChange={(e) =>
              navigateWithFilters({ dateFrom: e.target.value, page: 1 })
            }
            className="h-9 w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
          />
          <input
            type="date"
            aria-label="Date to"
            value={filters.dateTo ?? ""}
            onChange={(e) =>
              navigateWithFilters({ dateTo: e.target.value, page: 1 })
            }
            className="h-9 w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
          />
        </div>
      </div>

      <DataTable
        data={items}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No orders found"
        emptyDescription="Orders from your storefront or manual phone/WhatsApp orders will appear here."
        emptyAction={
          <Link href="/orders/new">
            <Button leftIcon={<ShoppingBag className="h-4 w-4" />}>
              Create Manual Order
            </Button>
          </Link>
        }
        footer={
          <Pagination
            page={page}
            pageCount={pageCount}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={(nextPage) => navigateWithFilters({ page: nextPage })}
          />
        }
      />
    </div>
  );
}
