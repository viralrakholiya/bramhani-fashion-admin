"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Package, Star, Trash2, X } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Select,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import type { ReviewListFilters, ReviewListItem } from "@/services/reviews";
import { deleteReviewAction, setReviewApprovalAction } from "./actions";

function StarRating({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center gap-0.5 text-admin-warning"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i < rating ? "fill-current" : "text-admin-border-strong"
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function ReviewsClient({
  items,
  total,
  page,
  pageSize,
  pageCount,
  filters,
}: {
  items: ReviewListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  filters: ReviewListFilters;
}) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(filters.search ?? "");
  const [deleteTarget, setDeleteTarget] =
    React.useState<ReviewListItem | null>(null);
  const [busy, setBusy] = React.useState(false);

  const navigateWithFilters = React.useCallback(
    (patch: Partial<ReviewListFilters>) => {
      const next: ReviewListFilters = { ...filters, ...patch };
      const params = new URLSearchParams();
      if (next.search?.trim()) params.set("search", next.search.trim());
      if (next.status && next.status !== "all") {
        params.set("status", next.status);
      }
      if (next.rating && next.rating !== "all") {
        params.set("rating", String(next.rating));
      }
      if (next.page && next.page > 1) params.set("page", String(next.page));
      const qs = params.toString();
      router.push(qs ? `/reviews?${qs}` : "/reviews");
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

  const handleApproval = async (item: ReviewListItem, approve: boolean) => {
    setBusy(true);
    const res = await setReviewApprovalAction(item.id, approve);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(approve ? "Review approved" : "Review rejected");
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await deleteReviewAction(deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Review deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const columns: DataTableColumn<ReviewListItem>[] = [
    {
      accessorKey: "productTitle",
      header: "Product",
      cell: ({ row }) => {
        const r = row.original;
        return (
          <div className="flex items-center gap-3 min-w-[180px]">
            {r.productImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={r.productImage}
                alt={r.productTitle}
                className="h-10 w-10 shrink-0 rounded-admin-md border border-admin-border object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                <Package className="h-4 w-4" />
              </div>
            )}
            <Link
              href={`/products/${r.productId}/edit`}
              className="text-sm font-medium text-admin-fg hover:underline line-clamp-2"
            >
              {r.productTitle}
            </Link>
          </div>
        );
      },
    },
    {
      accessorKey: "rating",
      header: "Rating & Review",
      cell: ({ row }) => {
        const r = row.original;
        return (
          <div className="max-w-md space-y-1">
            <div className="flex items-center gap-2">
              <StarRating rating={r.rating} />
              <span className="text-xs font-medium text-admin-fg">
                {r.name}
              </span>
              <span className="text-[11px] text-admin-fg-subtle">
                · {new Date(r.createdAt).toLocaleDateString()}
              </span>
            </div>
            {r.title && (
              <p className="text-sm font-semibold text-admin-fg">{r.title}</p>
            )}
            {r.body && (
              <p className="text-xs text-admin-fg-muted line-clamp-2">
                {r.body}
              </p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "isApproved",
      header: "Status",
      cell: ({ row }) =>
        row.original.isApproved ? (
          <Badge variant="success" dot>
            Approved
          </Badge>
        ) : (
          <Badge variant="warning" dot>
            Pending
          </Badge>
        ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const r = row.original;
        return (
          <div className="flex items-center justify-end gap-1.5">
            {!r.isApproved ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => handleApproval(r, true)}
                leftIcon={<Check className="h-3.5 w-3.5 text-admin-success" />}
              >
                Approve
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => handleApproval(r, false)}
                leftIcon={<X className="h-3.5 w-3.5" />}
              >
                Reject
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              disabled={busy}
              aria-label="Delete review"
              onClick={() => setDeleteTarget(r)}
              className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
          Reviews
        </h1>
        <p className="mt-1 text-sm text-admin-fg-muted">
          Moderate customer ratings and reviews before displaying them on your
          storefront.
        </p>
      </div>

      <div className="grid gap-3 rounded-admin-xl border border-admin-border bg-admin-surface p-4 shadow-admin-sm md:grid-cols-3">
        <SearchInput
          value={searchValue}
          onChange={setSearchValue}
          placeholder="Search product, reviewer, or comment..."
        />
        <Select
          aria-label="Filter by approval status"
          value={filters.status ?? "all"}
          onChange={(e) =>
            navigateWithFilters({
              status: e.target.value as ReviewListFilters["status"],
              page: 1,
            })
          }
          options={[
            { label: "All reviews", value: "all" },
            { label: "Pending approval", value: "pending" },
            { label: "Approved", value: "approved" },
          ]}
        />
        <Select
          aria-label="Filter by rating"
          value={filters.rating === "all" ? "all" : String(filters.rating)}
          onChange={(e) =>
            navigateWithFilters({
              rating:
                e.target.value === "all" ? "all" : Number(e.target.value),
              page: 1,
            })
          }
          options={[
            { label: "All ratings", value: "all" },
            { label: "5 stars", value: "5" },
            { label: "4 stars", value: "4" },
            { label: "3 stars", value: "3" },
            { label: "2 stars", value: "2" },
            { label: "1 star", value: "1" },
          ]}
        />
      </div>

      <DataTable
        data={items}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No reviews found"
        emptyDescription="Customer product reviews will appear here for moderation."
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete review?"
        description="This permanently removes the review from your store."
        confirmLabel="Delete Review"
      />
    </div>
  );
}
