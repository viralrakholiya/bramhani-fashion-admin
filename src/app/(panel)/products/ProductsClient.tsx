"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RowSelectionState } from "@tanstack/react-table";
import {
  CheckCircle2,
  Copy,
  Download,
  FolderPlus,
  Package,
  Pencil,
  Plus,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Modal,
  Select,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import { formatCurrency } from "@/lib/utils";
import type { CategoryListItem } from "@/services/categories";
import type { CollectionListItem } from "@/services/collections";
import type { ProductListFilters, ProductListItem } from "@/services/products";
import {
  bulkProductAction,
  deleteProductAction,
  duplicateProductAction,
} from "./actions";

export function ProductsClient({
  items,
  total,
  page,
  pageSize,
  pageCount,
  filters,
  categories,
  collections,
  currency,
}: {
  items: ProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  filters: ProductListFilters;
  categories: CategoryListItem[];
  collections: CollectionListItem[];
  currency: string;
}) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(filters.search ?? "");
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [deleteTarget, setDeleteTarget] =
    React.useState<ProductListItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);
  const [collectionModalOpen, setCollectionModalOpen] = React.useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = React.useState(
    collections[0]?.id ?? ""
  );
  const [busy, setBusy] = React.useState(false);

  const navigateWithFilters = React.useCallback(
    (patch: Partial<ProductListFilters>) => {
      const next: ProductListFilters = { ...filters, ...patch };
      const params = new URLSearchParams();
      if (next.search?.trim()) params.set("search", next.search.trim());
      if (next.categoryId && next.categoryId !== "all") {
        params.set("category", next.categoryId);
      }
      if (next.status && next.status !== "all") {
        params.set("status", next.status);
      }
      if (next.stock && next.stock !== "all") {
        params.set("stock", next.stock);
      }
      if (next.page && next.page > 1) {
        params.set("page", String(next.page));
      }
      const qs = params.toString();
      setRowSelection({});
      router.push(qs ? `/products?${qs}` : "/products");
    },
    [filters, router]
  );

  // Debounced search navigation
  React.useEffect(() => {
    const trimmed = searchValue.trim();
    if (trimmed === (filters.search ?? "")) return;
    const timer = setTimeout(() => {
      navigateWithFilters({ search: trimmed, page: 1 });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue, filters.search, navigateWithFilters]);

  const selectedIds = React.useMemo(
    () =>
      Object.entries(rowSelection)
        .filter(([, selected]) => selected)
        .map(([id]) => id),
    [rowSelection]
  );

  const exportUrl = React.useMemo(() => {
    const params = new URLSearchParams({ type: "products" });
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    if (filters.categoryId && filters.categoryId !== "all") {
      params.set("category", filters.categoryId);
    }
    if (filters.status && filters.status !== "all") {
      params.set("status", filters.status);
    }
    if (filters.stock && filters.stock !== "all") {
      params.set("stock", filters.stock);
    }
    return `/api/export?${params.toString()}`;
  }, [filters]);

  const handleDuplicate = async (item: ProductListItem) => {
    setBusy(true);
    const res = await duplicateProductAction(item.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Duplicated "${item.title}"`);
    router.refresh();
  };

  const handleDeleteOne = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await deleteProductAction(deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Product deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const handleBulk = async (
    action: "activate" | "deactivate" | "delete" | "add_to_collection"
  ) => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    const res = await bulkProductAction(
      selectedIds,
      action,
      action === "add_to_collection" ? selectedCollectionId : undefined
    );
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setRowSelection({});
    setBulkDeleteOpen(false);
    setCollectionModalOpen(false);
    toast.success("Bulk update completed");
    router.refresh();
  };

  const columns: DataTableColumn<ProductListItem>[] = [
    {
      accessorKey: "title",
      header: "Product",
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="flex items-center gap-3 min-w-[220px]">
            {p.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.thumbnail}
                alt={p.title}
                className="h-11 w-11 shrink-0 rounded-admin-md border border-admin-border object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                <Package className="h-4 w-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <Link
                href={`/products/${p.id}/edit`}
                className="font-medium text-admin-fg hover:underline truncate block"
              >
                {p.title}
              </Link>
              <p className="text-xs text-admin-fg-muted truncate">
                {p.sku ? `SKU: ${p.sku}` : `/${p.slug}`}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "categoryName",
      header: "Category",
      cell: ({ row }) =>
        row.original.categoryName ? (
          <span className="text-sm text-admin-fg">
            {row.original.categoryName}
          </span>
        ) : (
          <span className="text-xs text-admin-fg-subtle">Uncategorized</span>
        ),
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => (
        <div>
          <span className="font-medium text-admin-fg">
            {formatCurrency(row.original.price, currency)}
          </span>
          {row.original.comparePrice !== null && (
            <span className="ml-1.5 text-xs text-admin-fg-subtle line-through">
              {formatCurrency(row.original.comparePrice, currency)}
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "totalStock",
      header: "Inventory",
      cell: ({ row }) => {
        const p = row.original;
        const variantLabel = `${p.variantCount} variant${p.variantCount === 1 ? "" : "s"}`;
        if (p.totalStock <= 0) {
          return (
            <div className="space-y-0.5">
              <Badge variant="danger">Out of stock</Badge>
              <p className="text-[11px] text-admin-fg-subtle">{variantLabel}</p>
            </div>
          );
        }
        if (p.totalStock <= 5) {
          return (
            <div className="space-y-0.5">
              <Badge variant="warning">{p.totalStock} in stock</Badge>
              <p className="text-[11px] text-admin-fg-subtle">{variantLabel}</p>
            </div>
          );
        }
        return (
          <div className="space-y-0.5">
            <span className="text-sm font-medium text-admin-fg">
              {p.totalStock} in stock
            </span>
            <p className="text-[11px] text-admin-fg-subtle">{variantLabel}</p>
          </div>
        );
      },
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="flex flex-wrap gap-1">
            <Badge variant={p.isActive ? "success" : "neutral"} dot>
              {p.isActive ? "Active" : "Draft"}
            </Badge>
            {p.isNew && <Badge variant="info">New</Badge>}
            {p.isBestseller && <Badge variant="accent">Bestseller</Badge>}
            {p.isFeatured && <Badge variant="warning">Featured</Badge>}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/products/${p.id}/edit`}
              aria-label={`Edit ${p.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-admin-md text-admin-fg-muted transition-colors hover:bg-admin-surface-hover hover:text-admin-fg"
            >
              <Pencil className="h-4 w-4" />
            </Link>
            <Button
              size="icon"
              variant="ghost"
              disabled={busy}
              aria-label={`Duplicate ${p.title}`}
              title="Duplicate product"
              onClick={() => handleDuplicate(p)}
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              disabled={busy}
              aria-label={`Delete ${p.title}`}
              onClick={() => setDeleteTarget(p)}
              className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const categoryOptions = [
    { label: "All categories", value: "all" },
    ...categories.map((c) => ({
      label: `${"— ".repeat(c.depth)}${c.name}`,
      value: c.id,
    })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Products
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Manage catalog listings, pricing, images, variants, and dynamic
            attributes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/products/import"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3.5 text-sm font-medium text-admin-fg shadow-admin-sm transition-colors hover:bg-admin-surface-hover"
          >
            <Upload className="h-4 w-4" />
            <span>Import CSV</span>
          </Link>
          <a
            href={exportUrl}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3.5 text-sm font-medium text-admin-fg shadow-admin-sm transition-colors hover:bg-admin-surface-hover"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </a>
          <Link href="/products/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Add Product</Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-admin-xl border border-admin-border bg-admin-surface p-4 shadow-admin-sm md:grid-cols-4">
        <SearchInput
          value={searchValue}
          onChange={setSearchValue}
          placeholder="Search title, slug, or SKU..."
          className="md:col-span-1"
        />
        <Select
          aria-label="Filter by category"
          value={filters.categoryId ?? "all"}
          onChange={(e) =>
            navigateWithFilters({ categoryId: e.target.value, page: 1 })
          }
          options={categoryOptions}
        />
        <Select
          aria-label="Filter by status"
          value={filters.status ?? "all"}
          onChange={(e) =>
            navigateWithFilters({
              status: e.target.value as ProductListFilters["status"],
              page: 1,
            })
          }
          options={[
            { label: "All statuses", value: "all" },
            { label: "Active", value: "active" },
            { label: "Inactive / Draft", value: "inactive" },
            { label: "New arrivals", value: "new" },
            { label: "Bestsellers", value: "bestseller" },
            { label: "Featured", value: "featured" },
          ]}
        />
        <Select
          aria-label="Filter by stock"
          value={filters.stock ?? "all"}
          onChange={(e) =>
            navigateWithFilters({
              stock: e.target.value as ProductListFilters["stock"],
              page: 1,
            })
          }
          options={[
            { label: "All stock levels", value: "all" },
            { label: "In stock (> 5)", value: "in_stock" },
            { label: "Low stock (1–5)", value: "low_stock" },
            { label: "Out of stock (0)", value: "out_of_stock" },
          ]}
        />
      </div>

      {/* Bulk actions bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-admin-lg border border-admin-border-strong bg-admin-surface px-4 py-2.5 shadow-admin-sm">
          <span className="text-sm font-medium text-admin-fg">
            {selectedIds.length} product{selectedIds.length > 1 ? "s" : ""}{" "}
            selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => handleBulk("activate")}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Activate
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => handleBulk("deactivate")}
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
            >
              Deactivate
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || collections.length === 0}
              onClick={() => setCollectionModalOpen(true)}
              leftIcon={<FolderPlus className="h-3.5 w-3.5" />}
            >
              Add to Collection
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={busy}
              onClick={() => setBulkDeleteOpen(true)}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Delete
            </Button>
          </div>
        </div>
      )}

      <DataTable
        data={items}
        columns={columns}
        getRowId={(row) => row.id}
        enableRowSelection
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        emptyTitle="No products match your criteria"
        emptyDescription="Add a product or clear active search and filter controls."
        emptyAction={
          <Link href="/products/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>
              Add First Product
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteOne}
        loading={busy}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This permanently removes the product, its images, and its variants from your catalog."
        confirmLabel="Delete Product"
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => handleBulk("delete")}
        loading={busy}
        title={`Delete ${selectedIds.length} selected product${selectedIds.length > 1 ? "s" : ""}?`}
        description="This permanently deletes the selected products, their images, and their variants."
        confirmLabel="Delete Selected"
      />

      <Modal
        open={collectionModalOpen}
        onClose={() => setCollectionModalOpen(false)}
        title="Add to Collection"
        description={`Assign ${selectedIds.length} selected product${selectedIds.length > 1 ? "s" : ""} to an existing collection.`}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setCollectionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={busy}
              disabled={!selectedCollectionId}
              onClick={() => handleBulk("add_to_collection")}
            >
              Add Products
            </Button>
          </>
        }
      >
        <Select
          label="Collection"
          value={selectedCollectionId}
          onChange={(e) => setSelectedCollectionId(e.target.value)}
          options={collections.map((c) => ({ label: c.name, value: c.id }))}
        />
      </Modal>
    </div>
  );
}
