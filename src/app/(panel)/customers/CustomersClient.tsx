"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Users } from "lucide-react";
import { Badge } from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { formatCurrency } from "@/lib/utils";
import type { CustomerListItem } from "@/services/customers";

export function CustomersClient({
  items,
  total,
  page,
  pageSize,
  pageCount,
  search,
  currency,
}: {
  items: CustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  search: string;
  currency: string;
}) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(search);

  const navigate = React.useCallback(
    (nextSearch: string, nextPage: number) => {
      const params = new URLSearchParams();
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextPage > 1) params.set("page", String(nextPage));
      const qs = params.toString();
      router.push(qs ? `/customers?${qs}` : "/customers");
    },
    [router]
  );

  React.useEffect(() => {
    const trimmed = searchValue.trim();
    if (trimmed === search) return;
    const timer = setTimeout(() => {
      navigate(trimmed, 1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue, search, navigate]);

  const columns: DataTableColumn<CustomerListItem>[] = [
    {
      accessorKey: "name",
      header: "Customer",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div>
            <Link
              href={`/customers/${c.id}`}
              className="font-medium text-admin-fg hover:underline"
            >
              {c.name}
            </Link>
            <p className="text-xs text-admin-fg-muted">
              Joined {new Date(c.createdAt).toLocaleDateString()}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "phone",
      header: "Contact",
      cell: ({ row }) => (
        <div className="text-sm">
          <p className="text-admin-fg">{row.original.phone || "—"}</p>
          <p className="text-xs text-admin-fg-muted">
            {row.original.email || "No email"}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "ordersCount",
      header: "Orders",
      cell: ({ row }) => (
        <Badge variant="neutral">{row.original.ordersCount} orders</Badge>
      ),
    },
    {
      accessorKey: "totalSpent",
      header: "Total Spent",
      cell: ({ row }) => (
        <span className="font-semibold text-admin-fg">
          {formatCurrency(row.original.totalSpent, currency)}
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
            href={`/customers/${row.original.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-admin-md border border-admin-border px-2.5 text-xs font-medium text-admin-fg transition-colors hover:bg-admin-surface-hover"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Profile</span>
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
            Customers
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Browse registered and guest checkout customers, lifetime spend, and
            addresses.
          </p>
        </div>
        <Badge variant="neutral">
          <Users className="h-3.5 w-3.5" />
          {total} total
        </Badge>
      </div>

      <SearchInput
        value={searchValue}
        onChange={setSearchValue}
        placeholder="Search customers by name, email, or phone..."
        className="w-full max-w-sm"
      />

      <DataTable
        data={items}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No customers yet"
        emptyDescription="Customer records appear automatically when orders or registrations happen."
        footer={
          <Pagination
            page={page}
            pageCount={pageCount}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={(nextPage) => navigate(searchValue, nextPage)}
          />
        }
      />
    </div>
  );
}
