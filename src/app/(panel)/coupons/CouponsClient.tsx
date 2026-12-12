"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DiscountType } from "@prisma/client";
import { z } from "zod";
import { Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  Switch,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { SearchInput } from "@/components/common/SearchInput";
import { formatCurrency } from "@/lib/utils";
import type { CouponListItem } from "@/services/coupons";
import {
  deleteCouponAction,
  saveCouponAction,
  toggleCouponActiveAction,
} from "./actions";

const formSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, "Code must be at least 2 characters")
      .max(40)
      .regex(/^[A-Z0-9_-]+$/, "Use only A-Z, 0-9, - or _"),
    type: z.nativeEnum(DiscountType),
    value: z.coerce.number().positive("Value must be greater than 0"),
    minOrder: z.string(),
    maxDiscount: z.string(),
    usageLimit: z.string(),
    startsAt: z.string(),
    expiresAt: z.string(),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.type === DiscountType.PERCENT && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Percent discount cannot exceed 100%",
        path: ["value"],
      });
    }
    if (data.startsAt && data.expiresAt && data.expiresAt < data.startsAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be after start date",
        path: ["expiresAt"],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function CouponsClient({
  coupons,
  currency,
}: {
  coupons: CouponListItem[];
  currency: string;
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CouponListItem | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<CouponListItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: "",
      type: DiscountType.PERCENT,
      value: 10,
      minOrder: "",
      maxDiscount: "",
      usageLimit: "",
      startsAt: "",
      expiresAt: "",
      isActive: true,
    },
  });

  const watchedType = useWatch({ control: form.control, name: "type" });

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter((c) => c.code.toLowerCase().includes(q));
  }, [coupons, search]);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      code: "",
      type: DiscountType.PERCENT,
      value: 10,
      minOrder: "",
      maxDiscount: "",
      usageLimit: "",
      startsAt: "",
      expiresAt: "",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (c: CouponListItem) => {
    setEditing(c);
    form.reset({
      code: c.code,
      type: c.type,
      value: c.value,
      minOrder: c.minOrder !== null ? String(c.minOrder) : "",
      maxDiscount: c.maxDiscount !== null ? String(c.maxDiscount) : "",
      usageLimit: c.usageLimit !== null ? String(c.usageLimit) : "",
      startsAt: toDateInputValue(c.startsAt),
      expiresAt: toDateInputValue(c.expiresAt),
      isActive: c.isActive,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    const res = await saveCouponAction(editing?.id ?? null, {
      code: values.code,
      type: values.type,
      value: values.value,
      minOrder: values.minOrder.trim() ? Number(values.minOrder) : null,
      maxDiscount:
        values.type === DiscountType.PERCENT && values.maxDiscount.trim()
          ? Number(values.maxDiscount)
          : null,
      usageLimit: values.usageLimit.trim()
        ? Math.floor(Number(values.usageLimit))
        : null,
      startsAt: values.startsAt ? `${values.startsAt}T00:00:00.000Z` : null,
      expiresAt: values.expiresAt ? `${values.expiresAt}T23:59:59.999Z` : null,
      isActive: values.isActive,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(editing ? "Coupon updated" : "Coupon created");
    setModalOpen(false);
    router.refresh();
  };

  const handleToggle = async (c: CouponListItem, next: boolean) => {
    const res = await toggleCouponActiveAction(c.id, next);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Coupon ${next ? "activated" : "paused"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteCouponAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Coupon deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const columns: DataTableColumn<CouponListItem>[] = [
    {
      accessorKey: "code",
      header: "Code",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-admin-fg-subtle" />
          <span className="font-mono font-semibold text-admin-fg">
            {row.original.code}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "value",
      header: "Discount",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div>
            <p className="font-medium text-admin-fg">
              {c.type === DiscountType.PERCENT
                ? `${c.value}% off`
                : `${formatCurrency(c.value, currency)} flat`}
            </p>
            <p className="text-xs text-admin-fg-muted">
              {c.minOrder !== null
                ? `Min ${formatCurrency(c.minOrder, currency)}`
                : "No min order"}
              {c.maxDiscount !== null && c.type === DiscountType.PERCENT
                ? ` · Max ${formatCurrency(c.maxDiscount, currency)}`
                : ""}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "usedCount",
      header: "Usage",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <Badge variant="neutral">
            {c.usedCount}
            {c.usageLimit !== null ? ` / ${c.usageLimit}` : " used"}
          </Badge>
        );
      },
    },
    {
      accessorKey: "expiresAt",
      header: "Schedule",
      cell: ({ row }) => {
        const c = row.original;
        if (!c.startsAt && !c.expiresAt) {
          return <span className="text-xs text-admin-fg-subtle">Always</span>;
        }
        return (
          <div className="text-xs text-admin-fg-muted">
            {c.startsAt ? new Date(c.startsAt).toLocaleDateString() : "Now"} →{" "}
            {c.expiresAt
              ? new Date(c.expiresAt).toLocaleDateString()
              : "No expiry"}
          </div>
        );
      },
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
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Edit ${row.original.code}`}
            onClick={() => openEdit(row.original)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Delete ${row.original.code}`}
            onClick={() => setDeleteTarget(row.original)}
            className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const onInvalid = () => {
    const first = Object.values(form.formState.errors)[0];
    toast.error(first?.message || "Please check required coupon fields.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Coupons
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Create percentage or flat discount codes with minimum order rules
            and schedules.
          </p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
          New Coupon
        </Button>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search coupon codes..."
        className="w-full max-w-sm"
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No coupons yet"
        emptyDescription="Create promotional discount codes for storefront checkout and manual orders."
        emptyAction={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Create Coupon
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.code}` : "New Coupon"}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="coupon-form"
              loading={form.formState.isSubmitting}
            >
              {editing ? "Save Changes" : "Create Coupon"}
            </Button>
          </>
        }
      >
        <form
          id="coupon-form"
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Coupon code"
              placeholder="WELCOME10"
              error={form.formState.errors.code?.message}
              {...form.register("code", {
                onChange: (e) => {
                  e.target.value = e.target.value.toUpperCase();
                },
              })}
            />
            <Select
              label="Discount type"
              options={[
                { label: "Percentage (%)", value: DiscountType.PERCENT },
                { label: "Flat amount", value: DiscountType.FLAT },
              ]}
              {...form.register("type")}
            />
            <Input
              label={
                watchedType === DiscountType.PERCENT
                  ? "Percent (%)"
                  : "Flat amount"
              }
              type="number"
              min={0.01}
              step="0.01"
              error={form.formState.errors.value?.message}
              {...form.register("value")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Minimum order (optional)"
              type="number"
              min={0}
              step="0.01"
              placeholder="None"
              {...form.register("minOrder")}
            />
            {watchedType === DiscountType.PERCENT && (
              <Input
                label="Max discount cap"
                type="number"
                min={0}
                step="0.01"
                placeholder="No cap"
                {...form.register("maxDiscount")}
              />
            )}
            <Input
              label="Usage limit (optional)"
              type="number"
              min={1}
              placeholder="Unlimited"
              {...form.register("usageLimit")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start date (optional)"
              type="date"
              {...form.register("startsAt")}
            />
            <Input
              label="End date (optional)"
              type="date"
              error={form.formState.errors.expiresAt?.message}
              {...form.register("expiresAt")}
            />
          </div>

          <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Coupon active"
                  description="Only active coupons within their date range can be redeemed."
                />
              )}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete coupon "${deleteTarget?.code}"?`}
        description="Past orders using this coupon will retain their recorded discount amounts."
        confirmLabel="Delete Coupon"
      />
    </div>
  );
}
