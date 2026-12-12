"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Switch,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SearchInput } from "@/components/common/SearchInput";
import type { CollectionListItem } from "@/services/collections";
import {
  deleteCollectionAction,
  toggleCollectionActiveAction,
} from "./actions";

export function CollectionsClient({
  collections,
}: {
  collections: CollectionListItem[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [deleteTarget, setDeleteTarget] =
    React.useState<CollectionListItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
  }, [collections, search]);

  const handleToggle = async (item: CollectionListItem, next: boolean) => {
    const res = await toggleCollectionActiveAction(item.id, next);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Collection ${next ? "activated" : "hidden"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteCollectionAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Collection deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const columns: DataTableColumn<CollectionListItem>[] = [
    {
      accessorKey: "name",
      header: "Collection",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div className="flex items-center gap-3">
            {c.banner ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={c.banner}
                alt={c.name}
                className="h-10 w-16 shrink-0 rounded-admin-md border border-admin-border object-cover"
              />
            ) : (
              <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <Link
                href={`/collections/${c.id}/edit`}
                className="font-medium text-admin-fg hover:underline truncate block"
              >
                {c.name}
              </Link>
              <p className="text-xs text-admin-fg-muted truncate">/{c.slug}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "productCount",
      header: "Products",
      cell: ({ row }) => (
        <Badge variant="neutral">{row.original.productCount} products</Badge>
      ),
    },
    {
      accessorKey: "sortOrder",
      header: "Order",
      cell: ({ row }) => (
        <span className="text-sm text-admin-fg-muted">
          {row.original.sortOrder}
        </span>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Active",
      enableSorting: false,
      cell: ({ row }) => (
        <Switch
          checked={row.original.isActive}
          onCheckedChange={(checked) => handleToggle(row.original, checked)}
        />
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            href={`/collections/${row.original.id}/edit`}
            aria-label={`Edit ${row.original.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md text-admin-fg-muted transition-colors hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <Pencil className="h-4 w-4" />
          </Link>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Delete ${row.original.name}`}
            onClick={() => setDeleteTarget(row.original)}
            className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Collections
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Curate manual product collections for seasonal drops, lookbooks, and
            homepage carousels.
          </p>
        </div>
        <Link href="/collections/new">
          <Button leftIcon={<Plus className="h-4 w-4" />}>
            New Collection
          </Button>
        </Link>
      </div>

      <div className="flex items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search collections..."
          className="w-full max-w-sm"
        />
        <span className="text-xs text-admin-fg-muted">
          {filtered.length}{" "}
          {filtered.length === 1 ? "collection" : "collections"}
        </span>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No collections yet"
        emptyDescription="Create a curated collection and manually pick the products it features."
        emptyAction={
          <Link href="/collections/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>
              Create Collection
            </Button>
          </Link>
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete "${deleteTarget?.name}"?`}
        description="Products in this collection will remain in your catalog."
        confirmLabel="Delete Collection"
      />
    </div>
  );
}
