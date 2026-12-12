"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MessageSquareQuote, Pencil, Plus, Star, Trash2 } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  Input,
  Modal,
  Select,
  Switch,
  toast,
} from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/common/DataTable";
import { FormField } from "@/components/common/FormField";
import { SearchInput } from "@/components/common/SearchInput";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import type { TestimonialItem } from "@/services/testimonials";
import {
  deleteTestimonialAction,
  saveTestimonialAction,
  toggleTestimonialActiveAction,
} from "./actions";

const formSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  text: z.string().trim().min(1, "Quote text is required").max(1200),
  rating: z.coerce.number().int().min(1).max(5),
  image: z.string().trim(),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function TestimonialsClient({
  testimonials,
}: {
  testimonials: TestimonialItem[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TestimonialItem | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<TestimonialItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      text: "",
      rating: 5,
      image: "",
      isActive: true,
    },
  });

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return testimonials;
    return testimonials.filter(
      (t) =>
        t.name.toLowerCase().includes(q) || t.text.toLowerCase().includes(q)
    );
  }, [testimonials, search]);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: "",
      text: "",
      rating: 5,
      image: "",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (t: TestimonialItem) => {
    setEditing(t);
    form.reset({
      name: t.name,
      text: t.text,
      rating: t.rating,
      image: t.image ?? "",
      isActive: t.isActive,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    const res = await saveTestimonialAction(editing?.id ?? null, {
      name: values.name,
      text: values.text,
      rating: values.rating,
      image: values.image || null,
      isActive: values.isActive,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(editing ? "Testimonial updated" : "Testimonial added");
    setModalOpen(false);
    router.refresh();
  };

  const handleToggle = async (t: TestimonialItem, next: boolean) => {
    const res = await toggleTestimonialActiveAction(t.id, next);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Testimonial ${next ? "activated" : "hidden"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteTestimonialAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Testimonial deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const columns: DataTableColumn<TestimonialItem>[] = [
    {
      accessorKey: "name",
      header: "Author",
      cell: ({ row }) => {
        const t = row.original;
        return (
          <div className="flex items-center gap-3">
            {t.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={t.image}
                alt={t.name}
                className="h-9 w-9 shrink-0 rounded-full border border-admin-border object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                <MessageSquareQuote className="h-4 w-4" />
              </div>
            )}
            <span className="font-medium text-admin-fg">{t.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "rating",
      header: "Rating",
      cell: ({ row }) => (
        <div className="flex items-center gap-0.5 text-admin-warning">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${
                i < row.original.rating
                  ? "fill-current"
                  : "text-admin-border-strong"
              }`}
            />
          ))}
        </div>
      ),
    },
    {
      accessorKey: "text",
      header: "Quote",
      cell: ({ row }) => (
        <p className="max-w-md text-xs text-admin-fg-muted line-clamp-2">
          &ldquo;{row.original.text}&rdquo;
        </p>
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
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Edit ${row.original.name}`}
            onClick={() => openEdit(row.original)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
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

  const onInvalid = () => {
    const first = Object.values(form.formState.errors)[0];
    toast.error(first?.message || "Please check required testimonial fields.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Testimonials
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Curate verified customer stories displayed on the homepage.
          </p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
          New Testimonial
        </Button>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by author or quote..."
        className="w-full max-w-sm"
      />

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No testimonials yet"
        emptyDescription="Add customer quotes to build social proof on your homepage."
        emptyAction={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Add Testimonial
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Testimonial" : "New Testimonial"}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="testimonial-form"
              loading={form.formState.isSubmitting}
            >
              {editing ? "Save Changes" : "Add Testimonial"}
            </Button>
          </>
        }
      >
        <form
          id="testimonial-form"
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Author name"
              placeholder="e.g. Jordan Lee"
              error={form.formState.errors.name?.message}
              {...form.register("name")}
            />
            <Select
              label="Rating"
              options={[
                { label: "5 stars", value: "5" },
                { label: "4 stars", value: "4" },
                { label: "3 stars", value: "3" },
                { label: "2 stars", value: "2" },
                { label: "1 star", value: "1" },
              ]}
              {...form.register("rating")}
            />
          </div>

          <FormField
            label="Testimonial text"
            required
            error={form.formState.errors.text?.message}
          >
            <textarea
              rows={3}
              placeholder="Share what the customer loved about quality, experience, or delivery..."
              className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm focus:border-admin-ring focus:outline-none"
              {...form.register("text")}
            />
          </FormField>

          <FormField label="Photo (optional)">
            <Controller
              control={form.control}
              name="image"
              render={({ field }) => (
                <SingleImagePicker
                  value={field.value}
                  onChange={field.onChange}
                  folder="general"
                  label="Upload customer photo"
                  aspectClass="h-28"
                />
              )}
            />
          </FormField>

          <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Active on storefront"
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
        title={`Delete testimonial from "${deleteTarget?.name}"?`}
        description="This removes the testimonial from your store."
        confirmLabel="Delete Testimonial"
      />
    </div>
  );
}
