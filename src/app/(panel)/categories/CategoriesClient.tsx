"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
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
import { FormField } from "@/components/common/FormField";
import { SearchInput } from "@/components/common/SearchInput";
import { SeoPreviewCard } from "@/components/common/SeoPreviewCard";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import { slugify } from "@/lib/utils";
import type { CategoryListItem } from "@/services/categories";
import {
  deleteCategoryAction,
  saveCategoryAction,
  toggleCategoryActiveAction,
} from "./actions";

const formSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(120),
  slug: z.string().trim().max(140),
  h1Tag: z.string().trim().max(160),
  description: z.string().trim().max(3000),
  seoTitle: z.string().trim().max(200),
  seoDesc: z.string().trim().max(400),
  parentId: z.string(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
  image: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

export function CategoriesClient({
  categories,
}: {
  categories: CategoryListItem[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CategoryListItem | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<CategoryListItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [slugTouched, setSlugTouched] = React.useState(false);

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      slug: "",
      h1Tag: "",
      description: "",
      seoTitle: "",
      seoDesc: "",
      parentId: "",
      sortOrder: 0,
      isActive: true,
      image: "",
    },
  });

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.parentName?.toLowerCase().includes(q) ?? false)
    );
  }, [categories, search]);

  const openCreate = () => {
    setEditing(null);
    setSlugTouched(false);
    form.reset({
      name: "",
      slug: "",
      h1Tag: "",
      description: "",
      seoTitle: "",
      seoDesc: "",
      parentId: "",
      sortOrder: 0,
      isActive: true,
      image: "",
    });
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryListItem) => {
    setEditing(cat);
    setSlugTouched(true);
    form.reset({
      name: cat.name,
      slug: cat.slug,
      h1Tag: cat.h1Tag ?? "",
      description: cat.description ?? "",
      seoTitle: cat.seoTitle ?? "",
      seoDesc: cat.seoDesc ?? "",
      parentId: cat.parentId ?? "",
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
      image: cat.image ?? "",
    });
    setModalOpen(true);
  };

  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedSlug = useWatch({ control: form.control, name: "slug" });
  const watchedH1 = useWatch({ control: form.control, name: "h1Tag" });
  const watchedDesc = useWatch({ control: form.control, name: "description" });
  const watchedSeoTitle = useWatch({ control: form.control, name: "seoTitle" });
  const watchedSeoDesc = useWatch({ control: form.control, name: "seoDesc" });

  React.useEffect(() => {
    if (!slugTouched && modalOpen) {
      form.setValue("slug", slugify(watchedName || ""));
    }
  }, [watchedName, slugTouched, modalOpen, form]);

  const onSubmit = async (values: FormValues) => {
    const res = await saveCategoryAction(editing?.id ?? null, {
      name: values.name,
      slug: values.slug || slugify(values.name),
      h1Tag: values.h1Tag || null,
      description: values.description || null,
      seoTitle: values.seoTitle || null,
      seoDesc: values.seoDesc || null,
      parentId: values.parentId || null,
      sortOrder: values.sortOrder,
      isActive: values.isActive,
      image: values.image || null,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(editing ? "Category updated" : "Category created");
    setModalOpen(false);
    router.refresh();
  };

  const onInvalid = () => {
    const firstError = Object.values(form.formState.errors)[0];
    toast.error(firstError?.message || "Please check required category fields.");
  };

  const handleToggleActive = async (cat: CategoryListItem, next: boolean) => {
    const res = await toggleCategoryActiveAction(cat.id, next);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Category ${next ? "activated" : "hidden"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteCategoryAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Category deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const parentOptions = React.useMemo(() => {
    return [
      { label: "Top-level (no parent)", value: "" },
      ...categories
        .filter((c) => c.id !== editing?.id)
        .map((c) => ({
          label: `${"— ".repeat(c.depth)}${c.name}`,
          value: c.id,
        })),
    ];
  }, [categories, editing]);

  const columns: DataTableColumn<CategoryListItem>[] = [
    {
      accessorKey: "name",
      header: "Category",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div
            className="flex items-center gap-3"
            style={{ paddingLeft: `${c.depth * 20}px` }}
          >
            {c.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={c.image}
                alt={c.name}
                className="h-10 w-10 shrink-0 rounded-admin-md border border-admin-border object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                <FolderTree className="h-4 w-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-medium text-admin-fg truncate">{c.name}</p>
              <p className="text-xs text-admin-fg-muted truncate">/{c.slug}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "parentName",
      header: "Parent",
      cell: ({ row }) =>
        row.original.parentName ? (
          <Badge variant="neutral">{row.original.parentName}</Badge>
        ) : (
          <span className="text-xs text-admin-fg-subtle">Top level</span>
        ),
    },
    {
      id: "seo",
      header: "SEO",
      cell: ({ row }) => {
        const c = row.original;
        const hasSeo = Boolean(c.seoTitle && c.seoDesc);
        return hasSeo ? (
          <Badge variant="success">Configured</Badge>
        ) : c.h1Tag || c.seoTitle || c.seoDesc ? (
          <Badge variant="warning">Partial</Badge>
        ) : (
          <Badge variant="neutral">Default</Badge>
        );
      },
    },
    {
      accessorKey: "productCount",
      header: "Products",
      cell: ({ row }) => (
        <span className="text-sm font-medium text-admin-fg">
          {row.original.productCount}
        </span>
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
          onCheckedChange={(checked) =>
            handleToggleActive(row.original, checked)
          }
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Categories
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Organize nested product categories, storefront SEO headings, meta
            tags, and category artwork.
          </p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
          New Category
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search categories by name, slug, or parent..."
          className="w-full max-w-sm"
        />
        <span className="text-xs text-admin-fg-muted">
          {filtered.length} {filtered.length === 1 ? "category" : "categories"}
        </span>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="No categories yet"
        emptyDescription="Create your first category to structure your storefront navigation and SEO landing pages."
        emptyAction={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Create Category
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Category: ${editing.name}` : "New Category"}
        description="Configure hierarchy, storefront H1 heading, description, and search metadata."
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="category-form"
              loading={form.formState.isSubmitting}
            >
              {editing ? "Save Changes" : "Create Category"}
            </Button>
          </>
        }
      >
        <form
          id="category-form"
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Category name"
              placeholder="e.g. Featured, Accessories, Essentials"
              error={form.formState.errors.name?.message}
              {...form.register("name")}
            />
            <Input
              label="URL slug"
              placeholder="auto-generated"
              hint="Storefront URL: /categories/<slug>"
              error={form.formState.errors.slug?.message}
              {...form.register("slug", {
                onChange: () => setSlugTouched(true),
              })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Parent category"
              options={parentOptions}
              {...form.register("parentId")}
            />
            <Input
              label="Sort order"
              type="number"
              min={0}
              error={form.formState.errors.sortOrder?.message}
              {...form.register("sortOrder")}
            />
          </div>

          <FormField
            label="Category description"
            hint="Displayed on the storefront category page above or below the product grid."
          >
            <textarea
              rows={3}
              placeholder="Introductory copy describing the products featured in this category..."
              className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
              {...form.register("description")}
            />
          </FormField>

          <FormField label="Category image">
            <Controller
              control={form.control}
              name="image"
              render={({ field }) => (
                <SingleImagePicker
                  value={field.value}
                  onChange={field.onChange}
                  folder="categories"
                  label="Drop or click to upload category image"
                />
              )}
            />
          </FormField>

          <div className="space-y-4 rounded-admin-lg border border-admin-border p-4">
            <div>
              <h3 className="text-sm font-semibold text-admin-fg">
                Storefront SEO & Headings
              </h3>
              <p className="text-xs text-admin-fg-muted">
                Control the page H1 heading, meta title, and meta description
                for search engines.
              </p>
            </div>

            <SeoPreviewCard
              title={watchedSeoTitle}
              fallbackTitle={watchedH1 || watchedName || "Category Title"}
              slugPath={`/categories/${watchedSlug || "category-slug"}`}
              description={watchedSeoDesc}
              fallbackDescription={watchedDesc}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Page H1 tag (optional)"
                placeholder="Defaults to category name"
                hint="Primary on-page <h1> heading on storefront."
                error={form.formState.errors.h1Tag?.message}
                {...form.register("h1Tag")}
              />
              <Input
                label="Meta title (SEO title)"
                placeholder="50–60 characters recommended"
                error={form.formState.errors.seoTitle?.message}
                {...form.register("seoTitle")}
              />
            </div>

            <FormField
              label="Meta description"
              hint="140–160 characters recommended for search snippets."
            >
              <textarea
                rows={2}
                placeholder="Compelling summary for Google search results..."
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
                {...form.register("seoDesc")}
              />
            </FormField>
          </div>

          <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Active on storefront"
                  description="Hidden categories stay in admin without appearing on your store."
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
        title={`Delete "${deleteTarget?.name}"?`}
        description="Subcategories will move up one level and assigned products will become uncategorized."
        confirmLabel="Delete Category"
      />
    </div>
  );
}
