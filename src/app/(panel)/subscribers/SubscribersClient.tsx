"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Mail, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { Pagination } from "@/components/common/Pagination";
import { SearchInput } from "@/components/common/SearchInput";
import type { SubscriberItem } from "@/services/subscribers";
import { addSubscriberAction, deleteSubscriberAction } from "./actions";

export function SubscribersClient({
  items,
  total,
  page,
  pageSize,
  pageCount,
  search,
}: {
  items: SubscriberItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  search: string;
}) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState(search);
  const [addOpen, setAddOpen] = React.useState(false);
  const [emailInput, setEmailInput] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] =
    React.useState<SubscriberItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const navigate = React.useCallback(
    (nextSearch: string, nextPage: number) => {
      const params = new URLSearchParams();
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextPage > 1) params.set("page", String(nextPage));
      const qs = params.toString();
      router.push(qs ? `/subscribers?${qs}` : "/subscribers");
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

  const exportUrl = React.useMemo(() => {
    const params = new URLSearchParams({ type: "subscribers" });
    if (search.trim()) params.set("search", search.trim());
    return `/api/export?${params.toString()}`;
  }, [search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await addSubscriberAction(emailInput);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Subscriber added");
    setEmailInput("");
    setAddOpen(false);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteSubscriberAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Subscriber removed");
    setDeleteTarget(null);
    router.refresh();
  };

  const columns: DataTableColumn<SubscriberItem>[] = [
    {
      accessorKey: "email",
      header: "Email Address",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <Mail className="h-4 w-4 text-admin-fg-subtle" />
          <span className="font-medium text-admin-fg">{row.original.email}</span>
        </div>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Subscribed On",
      cell: ({ row }) => (
        <span className="text-xs text-admin-fg-muted">
          {new Date(row.original.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Remove ${row.original.email}`}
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
            Newsletter Subscribers
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Manage mailing list signups and export subscribers as CSV.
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
          <Button
            onClick={() => setAddOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Subscriber
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={searchValue}
          onChange={setSearchValue}
          placeholder="Search subscriber email..."
          className="w-full max-w-sm"
        />
        <Badge variant="neutral">{total} subscribers</Badge>
      </div>

      <DataTable
        data={items}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No subscribers yet"
        emptyDescription="Newsletter signups from your storefront footer and homepage will appear here."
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

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Subscriber"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-subscriber-form" loading={saving}>
              Add
            </Button>
          </>
        }
      >
        <form id="add-subscriber-form" onSubmit={handleAdd}>
          <Input
            label="Email address"
            type="email"
            required
            placeholder="subscriber@example.com"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Remove "${deleteTarget?.email}"?`}
        description="This removes the email address from your subscriber list."
        confirmLabel="Remove Subscriber"
      />
    </div>
  );
}
