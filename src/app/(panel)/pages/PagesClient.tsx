"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Switch,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SearchInput } from "@/components/common/SearchInput";
import type { StaticPageItem } from "@/services/pages";
import { deletePageAction, togglePageActiveAction } from "./actions";

export function PagesClient({ pages }: { pages: StaticPageItem[] }) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [deleteTarget, setDeleteTarget] =
    React.useState<StaticPageItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    );
  }, [pages, search]);

  const handleToggle = async (page: StaticPageItem, next: boolean) => {
    const res = await togglePageActiveAction(page.id, next);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Page ${next ? "published" : "hidden"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deletePageAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Page deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const columns: DataTableColumn<StaticPageItem>[] = [
    {
      accessorKey: "title",
      header: "Page",
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <Link
                href={`/pages/${p.id}/edit`}
                className="font-medium text-admin-fg hover:underline"
              >
                {p.title}
              </Link>
              <p className="text-xs text-admin-fg-muted">/pages/{p.slug}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "slug",
      header: "Slug",
      cell: ({ row }) => <Badge variant="neutral">{row.original.slug}</Badge>,
    },
    {
      accessorKey: "isActive",
      header: "Published",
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
            href={`/pages/${row.original.id}/edit`}
            aria-label={`Edit ${row.original.title}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <Pencil className="h-4 w-4" />
          </Link>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Delete ${row.original.title}`}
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
            Pages
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Create and edit storefront policy and informational pages (About,
            FAQ, Privacy, Terms, Shipping).
          </p>
        </div>
        <Link href="/pages/new">
          <Button leftIcon={<Plus className="h-4 w-4" />}>New Page</Button>
        </Link>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search pages by title or slug..."
        className="w-full max-w-sm"
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No static pages yet"
        emptyDescription="Create pages for About Us, FAQ, Shipping, Privacy Policy, and Terms."
        emptyAction={
          <Link href="/pages/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Create Page</Button>
          </Link>
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This permanently removes the page from your storefront."
        confirmLabel="Delete Page"
      />
    </div>
  );
}
